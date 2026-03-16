const fs = require('fs');
const path = require('path');
const os = require('os');
const https = require('https');

/**
 * Codex CLI provider — ported from MeterBar's CodexCliLocalService.swift
 *
 * Auth:     ~/.codex/auth.json → tokens.access_token + tokens.account_id
 * Endpoint: GET https://chatgpt.com/backend-api/wham/usage
 * Headers:  Authorization: Bearer {token}
 *           ChatGPT-Account-Id: {accountId}   ← CRITICAL for team plans
 *           Referer: https://chatgpt.com/
 *           Origin: https://chatgpt.com
 *           User-Agent: <browser UA>
 * Response: {
 *   plan_type: string,
 *   rate_limit?: {            ← null for free accounts
 *     allowed: bool,
 *     limit_reached: bool,
 *     primary_window: { used_percent: 0-100, limit_window_seconds, reset_after_seconds, reset_at: Unix ts }
 *     secondary_window?: { ... }
 *   },
 *   code_review_rate_limit?: { primary_window, secondary_window? },
 *   credits?: { has_credits, unlimited, balance }
 * }
 */
class CodexProvider {
  constructor() {
    this.displayName = 'Codex CLI';
    this.icon = 'codex';
    this.authFilePath = path.join(os.homedir(), '.codex', 'auth.json');
  }

  // ─── Auth File ────────────────────────────────────────────────────────────

  _readAuthFile() {
    try {
      if (!fs.existsSync(this.authFilePath)) return null;
      const raw = fs.readFileSync(this.authFilePath, 'utf-8');
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  /** Extract Bearer token from auth.json (tokens.access_token) */
  getAuthToken() {
    const auth = this._readAuthFile();
    return auth?.tokens?.access_token ?? null;
  }

  /** Extract account ID from auth.json (needed for team/workspace data) */
  getAccountId() {
    const auth = this._readAuthFile();
    return auth?.tokens?.account_id ?? null;
  }

  _isCodexInstalled() {
    try { return fs.existsSync(path.dirname(this.authFilePath)); } catch { return false; }
  }

  // ─── API Fetch ────────────────────────────────────────────────────────────

  _fetchUsage(token, accountId) {
    return new Promise((resolve, reject) => {
      const headers = {
        'Authorization': `Bearer ${token}`,
        'Accept': '*/*',
        'Referer': 'https://chatgpt.com/',
        'Origin': 'https://chatgpt.com',
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15',
      };

      // CRITICAL: Without this header the API returns free plan data even for team accounts
      if (accountId) {
        headers['ChatGPT-Account-Id'] = accountId;
      }

      const req = https.request({
        hostname: 'chatgpt.com',
        path: '/backend-api/wham/usage',
        method: 'GET',
        headers,
        timeout: 15000,
      }, (res) => {
        let data = '';
        res.on('data', c => (data += c));
        res.on('end', () => {
          if (res.statusCode === 401 || res.statusCode === 403) {
            reject(new Error('unauthorized'));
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

  _parseResponse(json) {
    const limits = [];

    const rateLimit = json.rate_limit;
    if (!rateLimit) {
      // Free account or no usage data yet
      return { limits: [], percentUsed: 0, plan: json.plan_type ?? 'free' };
    }

    // Primary window (5 hours = 18000 seconds) → session limit
    const primary = rateLimit.primary_window;
    if (primary) {
      limits.push({
        label: '5h Session',
        used: primary.used_percent,
        total: 100,
        percentUsed: Math.round(primary.used_percent),
        type: 'session',
        resetAt: primary.reset_at
          ? new Date(primary.reset_at * 1000).toISOString()
          : null,
      });
    }

    // Secondary window (7 days = 604800 seconds) → weekly limit
    const secondary = rateLimit.secondary_window;
    if (secondary) {
      limits.push({
        label: '7-Day Rolling',
        used: secondary.used_percent,
        total: 100,
        percentUsed: Math.round(secondary.used_percent),
        type: 'rolling',
        resetAt: secondary.reset_at
          ? new Date(secondary.reset_at * 1000).toISOString()
          : null,
      });
    }

    // Code review rate limit (7 days) — if available
    const codeReview = json.code_review_rate_limit;
    if (codeReview?.primary_window) {
      const cr = codeReview.primary_window;
      limits.push({
        label: 'Code Review',
        used: cr.used_percent,
        total: 100,
        percentUsed: Math.round(cr.used_percent),
        type: 'rolling',
        resetAt: cr.reset_at ? new Date(cr.reset_at * 1000).toISOString() : null,
      });
    }

    const maxPercent = limits.length > 0
      ? Math.max(...limits.map(l => l.percentUsed || 0))
      : 0;

    return {
      limits,
      percentUsed: maxPercent,
      plan: json.plan_type ?? 'plus',
    };
  }

  // ─── Main Entry ───────────────────────────────────────────────────────────

  async fetch() {
    const token = this.getAuthToken();
    const accountId = this.getAccountId();

    if (!token) {
      return {
        name: this.displayName,
        icon: this.icon,
        status: this._isCodexInstalled() ? 'local-only' : 'disconnected',
        limits: [],
        percentUsed: null,
        message: this._isCodexInstalled()
          ? 'Codex CLI detected. Run `codex login` to show live usage.'
          : 'Codex CLI not detected. Install: npm install -g @openai/codex',
      };
    }

    try {
      const json = await this._fetchUsage(token, accountId);
      const parsed = this._parseResponse(json);
      return {
        name: this.displayName,
        icon: this.icon,
        status: 'connected',
        ...parsed,
      };
    } catch (err) {
      if (err.message === 'unauthorized') {
        return {
          name: this.displayName,
          icon: this.icon,
          status: 'local-only',
          limits: [],
          percentUsed: null,
          message: 'Codex token expired. Run `codex logout && codex login` to refresh.',
        };
      }
      console.error('[Codex] API error:', err.message);
      return {
        name: this.displayName,
        icon: this.icon,
        status: 'local-only',
        limits: [],
        percentUsed: null,
        message: `API unavailable (${err.message}). Check your connection.`,
      };
    }
  }
}

module.exports = { CodexProvider };
