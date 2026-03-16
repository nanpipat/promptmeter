const fs = require('fs');
const path = require('path');
const https = require('https');
const os = require('os');
const { execSync } = require('child_process');

/**
 * Claude Code provider — ported from MeterBar's ClaudeCodeLocalService.swift
 *
 * Auth:     macOS Keychain service "Claude Code-credentials"
 *           JSON blob → claudeAiOauth.accessToken / refreshToken / expiresAt
 * Endpoint: GET https://api.anthropic.com/api/oauth/usage
 * Headers:  Authorization: Bearer {token}
 *           anthropic-beta: oauth-2025-04-20
 * Response: { five_hour: { utilization: 0-100, resets_at: ISO8601 },
 *             seven_day: { utilization, resets_at },
 *             seven_day_sonnet?: { utilization, resets_at } }
 */
class ClaudeProvider {
  constructor() {
    this.displayName = 'Claude Code';
    this.icon = 'claude';
  }

  // ─── Keychain ──────────────────────────────────────────────────────────────

  /** Read raw JSON blob from Keychain service "Claude Code-credentials" */
  _readKeychainBlob() {
    try {
      const raw = execSync(
        'security find-generic-password -s "Claude Code-credentials" -w 2>/dev/null',
        { timeout: 5000, stdio: ['pipe', 'pipe', 'pipe'] }
      ).toString().trim();
      if (!raw) return null;
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  /** Extract OAuth credential object from Keychain blob */
  _getCredentials() {
    const blob = this._readKeychainBlob();
    if (!blob?.claudeAiOauth) return null;
    return blob.claudeAiOauth; // { accessToken, refreshToken, expiresAt (ms), scopes, subscriptionType, rateLimitTier }
  }

  // ─── Token Refresh ────────────────────────────────────────────────────────

  /** Attempt to refresh an expired token. Returns new access token or null. */
  async _refreshToken(refreshToken) {
    return new Promise((resolve) => {
      const body = JSON.stringify({ grant_type: 'refresh_token', refresh_token: refreshToken });
      const req = https.request({
        hostname: 'api.anthropic.com',
        path: '/oauth/token',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'anthropic-beta': 'oauth-2025-04-20',
          'Content-Length': Buffer.byteLength(body),
        },
        timeout: 10000,
      }, (res) => {
        let data = '';
        res.on('data', c => (data += c));
        res.on('end', () => {
          try {
            const json = JSON.parse(data);
            resolve(json.access_token ?? null);
          } catch {
            resolve(null);
          }
        });
      });
      req.on('error', () => resolve(null));
      req.on('timeout', () => { req.destroy(); resolve(null); });
      req.write(body);
      req.end();
    });
  }

  // ─── API Fetch ────────────────────────────────────────────────────────────

  _fetchUsage(token) {
    return new Promise((resolve, reject) => {
      const req = https.request({
        hostname: 'api.anthropic.com',
        path: '/api/oauth/usage',
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json',
          'Content-Type': 'application/json',
          'anthropic-beta': 'oauth-2025-04-20',
        },
        timeout: 15000,
      }, (res) => {
        let data = '';
        res.on('data', c => (data += c));
        res.on('end', () => {
          if (res.statusCode === 401 || res.statusCode === 403) {
            reject(new Error('unauthorized'));
            return;
          }
          if (res.statusCode === 429) {
            reject(new Error('rate_limited'));
            return;
          }
          if (res.statusCode < 200 || res.statusCode >= 300) {
            reject(new Error(`http_${res.statusCode}`));
            return;
          }
          try {
            resolve(JSON.parse(data));
          } catch {
            reject(new Error('parse_error'));
          }
        });
      });
      req.on('error', reject);
      req.on('timeout', () => { req.destroy(); reject(new Error('timeout')); });
      req.end();
    });
  }

  // ─── Response Parsing ─────────────────────────────────────────────────────

  /**
   * Parse /api/oauth/usage response.
   * utilization is already 0–100 percentage (per MeterBar source).
   */
  _parseResponse(json, creds) {
    const limits = [];

    // 5-hour session window
    if (json.five_hour) {
      const w = json.five_hour;
      limits.push({
        label: '5h Session',
        used: w.utilization,
        total: 100,
        percentUsed: Math.round(w.utilization),
        type: 'session',
        resetAt: w.resets_at ?? null,
      });
    }

    // 7-day all-models rolling window
    if (json.seven_day) {
      const w = json.seven_day;
      limits.push({
        label: '7-Day Rolling',
        used: w.utilization,
        total: 100,
        percentUsed: Math.round(w.utilization),
        type: 'rolling',
        resetAt: w.resets_at ?? null,
      });
    }

    // 7-day Sonnet-only rolling window (optional)
    if (json.seven_day_sonnet) {
      const w = json.seven_day_sonnet;
      limits.push({
        label: '7-Day Sonnet',
        used: w.utilization,
        total: 100,
        percentUsed: Math.round(w.utilization),
        type: 'rolling',
        resetAt: w.resets_at ?? null,
      });
    }

    const maxPercent = limits.length > 0
      ? Math.max(...limits.map(l => l.percentUsed || 0))
      : 0;

    return {
      limits,
      percentUsed: maxPercent,
      plan: creds?.subscriptionType ?? creds?.rateLimitTier ?? 'max',
    };
  }

  // ─── Local Stats Fallback ─────────────────────────────────────────────────

  _isClaudeInstalled() {
    const dirs = [
      path.join(os.homedir(), '.claude'),
      path.join(os.homedir(), '.claude.ai'),
    ];
    return dirs.some(d => { try { return fs.existsSync(d); } catch { return false; } });
  }

  _readLocalStats() {
    const projectsDir = path.join(os.homedir(), '.claude', 'projects');
    const stats = { totalConversations: 0, last5hConversations: 0, last7dConversations: 0 };
    try {
      if (!fs.existsSync(projectsDir)) return stats;
      const now = Date.now();
      const fiveHoursAgo = now - 5 * 60 * 60 * 1000;
      const sevenDaysAgo = now - 7 * 24 * 60 * 60 * 1000;
      const projects = fs.readdirSync(projectsDir).filter(f => {
        try { return fs.statSync(path.join(projectsDir, f)).isDirectory(); } catch { return false; }
      });
      for (const proj of projects) {
        const files = fs.readdirSync(path.join(projectsDir, proj)).filter(f => f.endsWith('.jsonl'));
        stats.totalConversations += files.length;
        for (const file of files) {
          try {
            const mtime = fs.statSync(path.join(projectsDir, proj, file)).mtime.getTime();
            if (mtime >= fiveHoursAgo) stats.last5hConversations++;
            if (mtime >= sevenDaysAgo) stats.last7dConversations++;
          } catch { /* skip */ }
        }
      }
    } catch { /* silently fail */ }
    return stats;
  }

  _buildLocalResult(localStats, message) {
    const isInstalled = this._isClaudeInstalled();
    const sessionLimit = 20, rollingLimit = 200;
    const sessionPct = Math.min(Math.round((localStats.last5hConversations / sessionLimit) * 100), 100);
    const rollingPct = Math.min(Math.round((localStats.last7dConversations / rollingLimit) * 100), 100);

    const limits = isInstalled ? [
      {
        label: '5h Session (est.)',
        used: localStats.last5hConversations,
        total: sessionLimit,
        percentUsed: sessionPct,
        type: 'session',
        isEstimate: true,
      },
      {
        label: '7-Day Rolling (est.)',
        used: localStats.last7dConversations,
        total: rollingLimit,
        percentUsed: rollingPct,
        type: 'rolling',
        isEstimate: true,
      },
    ] : [];

    return {
      name: this.displayName,
      icon: this.icon,
      status: isInstalled ? 'local-only' : 'disconnected',
      limits,
      percentUsed: limits.length > 0 ? Math.max(sessionPct, rollingPct) : null,
      localStats,
      message,
    };
  }

  // ─── Main Entry ───────────────────────────────────────────────────────────

  async fetch() {
    const localStats = this._readLocalStats();
    const creds = this._getCredentials();

    if (!creds) {
      return this._buildLocalResult(
        localStats,
        this._isClaudeInstalled()
          ? 'Claude Code detected. Run `claude login` to show live usage.'
          : 'Claude Code not detected. Install: npm i -g @anthropic-ai/claude-code'
      );
    }

    // Check token expiry (expiresAt is in milliseconds)
    let token = creds.accessToken;
    const isExpired = creds.expiresAt && Date.now() >= creds.expiresAt;

    if (isExpired && creds.refreshToken) {
      const newToken = await this._refreshToken(creds.refreshToken);
      if (newToken) {
        token = newToken;
      }
      // If refresh failed, still try the existing token — server may still honor it
    }

    try {
      const json = await this._fetchUsage(token);
      const parsed = this._parseResponse(json, creds);
      return {
        name: this.displayName,
        icon: this.icon,
        status: 'connected',
        ...parsed,
        localStats,
      };
    } catch (err) {
      if (err.message === 'unauthorized') {
        return this._buildLocalResult(
          localStats,
          'Claude Code token expired. Run `claude logout && claude login` to refresh.'
        );
      }
      if (err.message === 'rate_limited') {
        return this._buildLocalResult(localStats, 'API rate limited. Showing local estimates.');
      }
      // Network error or other — fall back gracefully
      console.error('[Claude] API error:', err.message);
      return this._buildLocalResult(localStats, `API unavailable (${err.message}). Showing local estimates.`);
    }
  }
}

module.exports = { ClaudeProvider };
