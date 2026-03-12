/**
 * Auto-detects AI providers that are already authenticated on this machine.
 * Checks: shell env vars, Claude Code CLI, Cursor app, config files.
 *
 * Returns: { [providerId]: { key, source, label, installed } }
 */

import { readFile, readdir, stat } from 'fs/promises'
import { homedir, platform } from 'os'
import { join } from 'path'
import { execFileSync, execSync } from 'child_process'

const HOME = homedir()

async function tryReadJSON(filePath) {
  try { return JSON.parse(await readFile(filePath, 'utf-8')) } catch { return null }
}

function tryExec(cmd) {
  try {
    return execSync(cmd, { encoding: 'utf-8', timeout: 3000, stdio: ['pipe', 'pipe', 'pipe'] })
  } catch { return null }
}

/**
 * Load the user's full login-shell env.
 * Electron apps launched from Dock/Finder don't inherit ~/.zshrc env vars,
 * so we spawn a login shell to pick them up.
 */
function loadShellEnv() {
  try {
    const shell = process.env.SHELL || '/bin/zsh'
    const raw = execFileSync(shell, ['-l', '-c', 'env'], {
      encoding: 'utf-8',
      timeout: 5000,
      env: { HOME, PATH: process.env.PATH || '/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin' },
    })
    const env = { ...process.env }
    for (const line of raw.split('\n')) {
      const idx = line.indexOf('=')
      if (idx > 0) env[line.slice(0, idx)] = line.slice(idx + 1)
    }
    return env
  } catch {
    return process.env
  }
}

/**
 * Aggregate today's Claude Code usage from ~/.claude/projects/**‌/*.jsonl
 * Returns { inputTokens, outputTokens, cacheReadTokens, cacheCreateTokens, messageCount }
 */
async function readClaudeCodeTodayUsage() {
  const today = new Date().toISOString().slice(0, 10) // "YYYY-MM-DD"
  const projectsDir = join(HOME, '.claude', 'projects')

  let inputTokens = 0, outputTokens = 0, cacheReadTokens = 0, cacheCreateTokens = 0, messageCount = 0

  let projectDirs
  try { projectDirs = await readdir(projectsDir) } catch { return null }

  await Promise.all(projectDirs.map(async (proj) => {
    const projPath = join(projectsDir, proj)

    // Collect .jsonl files in this project dir (and subagents/)
    async function collectJsonl(dir) {
      let entries
      try { entries = await readdir(dir, { withFileTypes: true }) } catch { return [] }
      const files = []
      for (const e of entries) {
        if (e.isDirectory()) {
          files.push(...await collectJsonl(join(dir, e.name)))
        } else if (e.name.endsWith('.jsonl')) {
          files.push(join(dir, e.name))
        }
      }
      return files
    }

    const jsonlFiles = await collectJsonl(projPath)

    await Promise.all(jsonlFiles.map(async (filePath) => {
      // Skip files not modified today (fast path)
      try {
        const s = await stat(filePath)
        const mtime = s.mtime.toISOString().slice(0, 10)
        if (mtime < today) return
      } catch { return }

      let text
      try { text = await readFile(filePath, 'utf-8') } catch { return }

      for (const line of text.split('\n')) {
        if (!line.includes('"assistant"') || !line.includes(today)) continue
        try {
          const entry = JSON.parse(line)
          if (entry.type !== 'assistant') continue
          const ts = entry.timestamp || ''
          if (!ts.startsWith(today)) continue
          const usage = entry.message?.usage
          if (!usage) continue
          inputTokens      += usage.input_tokens || 0
          outputTokens     += usage.output_tokens || 0
          cacheReadTokens  += usage.cache_read_input_tokens || 0
          cacheCreateTokens += usage.cache_creation_input_tokens || 0
          messageCount++
        } catch { /* malformed line */ }
      }
    }))
  }))

  return { inputTokens, outputTokens, cacheReadTokens, cacheCreateTokens, messageCount }
}

export async function autoDetectProviders() {
  const env = loadShellEnv()
  const detected = {}

  // ── 1. Environment variables ──────────────────────────────────────────────
  if (env.OPENAI_API_KEY) {
    detected.openai = { key: env.OPENAI_API_KEY, source: 'env', label: 'OPENAI_API_KEY' }
  }
  if (env.ANTHROPIC_API_KEY) {
    detected.anthropic = { key: env.ANTHROPIC_API_KEY, source: 'env', label: 'ANTHROPIC_API_KEY' }
  }
  if (env.OPENROUTER_API_KEY) {
    detected.openrouter = { key: env.OPENROUTER_API_KEY, source: 'env', label: 'OPENROUTER_API_KEY' }
  }

  // ── 2. Claude Code CLI ────────────────────────────────────────────────────
  // Detect via binary OR local stats file (~/.claude/stats-cache.json)
  const claudeInstalled = !!tryExec('which claude 2>/dev/null')
  const statsPath = join(HOME, '.claude', 'stats-cache.json')
  const statsData = await tryReadJSON(statsPath)

  if (claudeInstalled || statsData) {
    // Key resolution: file → keychain → env var (claude uses ANTHROPIC_API_KEY too)
    let claudeKey = null

    for (const p of [
      join(HOME, '.claude', '.credentials.json'),
      join(HOME, '.claude', 'config.json'),
      join(HOME, '.claude', 'auth.json'),
    ]) {
      const data = await tryReadJSON(p)
      if (!data) continue
      claudeKey = data.claudeApiKey || data.api_key || data.apiKey
        || data.ANTHROPIC_API_KEY || data.accessToken || data.oauthToken
      if (claudeKey) break
    }

    if (!claudeKey && platform() === 'darwin') {
      const kc = tryExec('security find-generic-password -s "claude.ai" -w 2>/dev/null')
      if (kc?.trim()) claudeKey = kc.trim()
    }

    // Fall back to ANTHROPIC_API_KEY env var — Claude Code uses it too
    if (!claudeKey && env.ANTHROPIC_API_KEY) claudeKey = env.ANTHROPIC_API_KEY

    detected.claude_code = {
      key: claudeKey || null,
      source: 'claude_cli',
      label: 'Claude Code',
      installed: true,
    }

    // Read today's usage directly from JSONL files (stats-cache.json is often stale)
    const todayUsage = await readClaudeCodeTodayUsage()
    detected.claude_code.localStats = todayUsage

    // Don't show a separate "Anthropic" row when Claude Code is installed
    delete detected.anthropic
  }

  // ── 3. Gemini ─────────────────────────────────────────────────────────────
  const geminiKey = env.GEMINI_API_KEY || env.GOOGLE_AI_API_KEY || env.GOOGLE_API_KEY || null
  if (geminiKey) {
    detected.gemini = { key: geminiKey, source: 'env', label: 'GEMINI_API_KEY' }
  }

  // ── 4. OpenAI Codex CLI ───────────────────────────────────────────────────
  // Codex CLI (~/.codex/) uses OPENAI_API_KEY or its own config
  const codexConfigPaths = [
    join(HOME, '.codex', 'config.json'),
    join(HOME, '.codex', 'config.toml'),  // toml parsed as text
  ]
  let codexKey = null
  for (const p of codexConfigPaths) {
    const raw = await tryReadJSON(p)
    if (raw) {
      codexKey = raw.apiKey || raw.api_key || raw.openai_api_key
        || raw.providers?.openai?.apiKey || null
      if (codexKey) break
    } else {
      // Try reading as plain TOML (simple key = "value" lines)
      try {
        const { readFile } = await import('fs/promises')
        const text = await readFile(p, 'utf-8')
        const match = text.match(/api[_-]?key\s*=\s*["']?([^\s"'\n]+)["']?/i)
        if (match) { codexKey = match[1]; break }
      } catch {}
    }
  }
  // Fall back to OPENAI_API_KEY if codex is installed
  const codexInstalled = !!tryExec('which codex 2>/dev/null')
  if (codexInstalled && !codexKey && env.OPENAI_API_KEY) {
    codexKey = env.OPENAI_API_KEY
  }
  if (codexKey || codexInstalled) {
    detected.codex = {
      key: codexKey || null,
      source: 'codex_cli',
      label: 'OpenAI Codex CLI',
      installed: codexInstalled,
    }
    // Don't double-count with openai if we have a separate codex key
    if (codexKey && codexKey === env.OPENAI_API_KEY && detected.openai) {
      // Same key — keep openai, skip codex to avoid double-count
      delete detected.codex
    }
  }

  // ── 5. Cursor ─────────────────────────────────────────────────────────────
  if (platform() === 'darwin') {
    const cursorStorage = join(HOME, 'Library', 'Application Support', 'Cursor', 'User', 'globalStorage', 'storage.json')
    const data = await tryReadJSON(cursorStorage)
    if (data) {
      const token = data['cursor.auth.accessToken']
        || data['cursorAuth/accessToken']
        || data['cursor.accessToken']
      if (token) {
        detected.cursor = { key: token, source: 'cursor_app', label: 'Cursor App' }
      } else if (Object.keys(data).some(k => k.toLowerCase().startsWith('cursor'))) {
        detected.cursor = { key: null, source: 'cursor_app', label: 'Cursor App', installed: true }
      }
    }
  }

  // ── 6. Windsurf ───────────────────────────────────────────────────────────
  // Windsurf requires manual login — we detect install only, no auto key
  if (platform() === 'darwin') {
    const windsurfStorage = join(HOME, 'Library', 'Application Support', 'Windsurf', 'User', 'globalStorage', 'storage.json')
    const data = await tryReadJSON(windsurfStorage)
    if (data) {
      const token = data['windsurf.auth.accessToken'] || data['windsurfAuth/accessToken']
        || data['codeium.apiKey'] || data['codeium.accessToken']
      if (token) {
        detected.windsurf = { key: token, source: 'windsurf_app', label: 'Windsurf', installed: true }
      } else {
        detected.windsurf = { key: null, source: 'windsurf_app', label: 'Windsurf — login required', installed: true }
      }
    }
  }

  return detected
}
