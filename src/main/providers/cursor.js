const fs = require('fs');
const path = require('path');
const os = require('os');
const https = require('https');
const { execSync } = require('child_process');

/**
 * Cursor provider — ported from MeterBar's CursorLocalService.swift
 *
 * Auth:     SQLite DB at ~/Library/Application Support/Cursor/User/globalStorage/state.vscdb
 *           Key: 'cursorAuth/accessToken' → JWT token
 *           Decode JWT sub claim → userId (strip 'auth0|' prefix if present)
 * Cookie:   WorkosCursorSessionToken={userId}%3A%3A{token}  (URL-encoded ::)
 * Endpoint: GET https://cursor.com/api/usage-summary
 * Headers:  Cookie: WorkosCursorSessionToken=...
 *           Accept: star/star
 *           Content-Type: application/json
 *           Origin: https://cursor.com
 *           Referer: https://cursor.com/dashboard?tab=usage
 *           User-Agent: Mozilla/5.0 ...
 * Response: {
 *   billingCycleEnd?: ISO8601,
 *   membershipType?: string,
 *   individualUsage?: {
 *     plan?: { used, total, remaining, included, bonus },
 *     onDemand?: { used, limit, remaining, enabled }
 *   }
 * }
 */
class CursorProvider {
  constructor() {
    this.displayName = 'Cursor';
    this.icon = 'cursor';
    this.homeDir = os.homedir();
  }

  // ─── Database Discovery ───────────────────────────────────────────────────

  _getDbPath(forceRescan = false) {
    const h = this.homeDir;
    const candidates = [
      `${h}/Library/Application Support/Cursor/User/globalStorage/state.vscdb`,
      `${h}/Library/Application Support/Cursor/state.vscdb`,
      `${h}/.config/Cursor/User/globalStorage/state.vscdb`,
      `${h}/Library/Application Support/Cursor/User/workspaceStorage/state.vscdb`,
      `${h}/Library/Application Support/Cursor/globalStorage/state.vscdb`,
    ];

    for (const p of candidates) {
      if (fs.existsSync(p)) return p;
    }

    if (forceRescan) {
      const bases = [
        `${h}/Library/Application Support/Cursor`,
        `${h}/.config/Cursor`,
      ];
      for (const base of bases) {
        const found = this._findDbRecursively(base);
        if (found) return found;
      }
    }

    return null;
  }

  _findDbRecursively(dir) {
    try {
      if (!fs.existsSync(dir)) return null;
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const e of entries) {
        const full = path.join(dir, e.name);
        if (e.isFile() && e.name === 'state.vscdb') return full;
        if (e.isDirectory()) {
          const found = this._findDbRecursively(full);
          if (found) return found;
        }
      }
    } catch { /* permission denied etc */ }
    return null;
  }

  _isCursorInstalled() {
    const cursorDir = `${this.homeDir}/Library/Application Support/Cursor`;
    try { return fs.existsSync(cursorDir); } catch { return false; }
  }

  // ─── SQLite Token Read ────────────────────────────────────────────────────

  /**
   * Read cursorAuth/accessToken from state.vscdb using sqlite3 CLI.
   * Returns { userId, token } or null.
   */
  getAccessToken(forceRescan = false) {
    const dbPath = this._getDbPath(forceRescan);
    if (!dbPath) return null;

    if (!fs.existsSync(dbPath) || !fs.statSync(dbPath).isFile()) return null;

    try {
      // sqlite3 ships with macOS
      const result = execSync(
        `sqlite3 "${dbPath}" "SELECT value FROM ItemTable WHERE key = 'cursorAuth/accessToken';"`,
        { timeout: 5000, stdio: ['pipe', 'pipe', 'pipe'] }
      ).toString().trim();

      if (!result || result.length < 20) return null;

      const userId = this._extractUserIdFromJWT(result);
      if (!userId) {
        console.warn('[Cursor] Could not extract userId from JWT');
        return null;
      }

      return { userId, token: result };
    } catch (err) {
      console.error('[Cursor] SQLite read error:', err.message);
      return null;
    }
  }

  // ─── JWT Decode ───────────────────────────────────────────────────────────

  /** Decode JWT payload and extract 'sub' claim as userId */
  _extractUserIdFromJWT(token) {
    try {
      const parts = token.split('.');
      if (parts.length < 2) return null;

      // Add padding for base64
      let payload = parts[1];
      const rem = payload.length % 4;
      if (rem > 0) payload += '='.repeat(4 - rem);

      // base64url → base64
      payload = payload.replace(/-/g, '+').replace(/_/g, '/');

      const decoded = JSON.parse(Buffer.from(payload, 'base64').toString('utf-8'));
      const sub = decoded.sub;
      if (!sub) return null;

      // sub may be "auth0|12345" — take the part after '|'
      return sub.includes('|') ? sub.split('|').pop() : sub;
    } catch {
      return null;
    }
  }

  /** Format auth cookie: userId::token (URL-encoded ::) */
  _formatCookie(userId, token) {
    return `${userId}%3A%3A${token}`;
  }

  // ─── API Fetch ────────────────────────────────────────────────────────────

  _fetchUsageSummary(userId, token) {
    return new Promise((resolve, reject) => {
      const cookie = this._formatCookie(userId, token);
      const req = https.request({
        hostname: 'cursor.com',
        path: '/api/usage-summary',
        method: 'GET',
        headers: {
          'Accept': '*/*',
          'Content-Type': 'application/json',
          'Cookie': `WorkosCursorSessionToken=${cookie}`,
          'Origin': 'https://cursor.com',
          'Referer': 'https://cursor.com/dashboard?tab=usage',
          'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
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

    // Parse billing cycle end for reset time
    let resetAt = null;
    if (json.billingCycleEnd) {
      const d = new Date(json.billingCycleEnd);
      if (!isNaN(d.getTime())) resetAt = d.toISOString();
    }

    // Plan usage (primary monthly limit)
    const plan = json.individualUsage?.plan;
    if (plan) {
      const used = plan.used ?? 0;
      const total = plan.total ?? plan.included ?? 500;
      const pct = total > 0 ? Math.min(Math.round((used / total) * 100), 100) : 0;
      limits.push({
        label: 'Monthly Plan',
        used,
        total,
        percentUsed: pct,
        type: 'monthly',
        resetAt,
      });
    }

    // On-demand usage (if enabled)
    const onDemand = json.individualUsage?.onDemand;
    if (onDemand?.enabled && (onDemand.used > 0 || onDemand.limit > 0)) {
      const used = onDemand.used ?? 0;
      const limit = onDemand.limit ?? 0;
      const pct = limit > 0 ? Math.min(Math.round((used / limit) * 100), 100) : 0;
      limits.push({
        label: 'On-Demand',
        used,
        total: limit > 0 ? limit : null,
        percentUsed: pct,
        type: 'monthly',
        resetAt,
      });
    }

    const maxPercent = limits.length > 0
      ? Math.max(...limits.map(l => l.percentUsed || 0))
      : 0;

    return {
      limits,
      percentUsed: maxPercent,
      plan: json.membershipType ?? 'pro',
    };
  }

  // ─── Main Entry ───────────────────────────────────────────────────────────

  async fetch() {
    if (!this._isCursorInstalled()) {
      return {
        name: this.displayName,
        icon: this.icon,
        status: 'disconnected',
        limits: [],
        percentUsed: null,
        message: 'Cursor not detected. Download from cursor.com',
      };
    }

    // Try without rescan first (faster), then with rescan if not found
    const auth = this.getAccessToken(false) ?? this.getAccessToken(true);

    if (!auth) {
      return {
        name: this.displayName,
        icon: this.icon,
        status: 'local-only',
        limits: [],
        percentUsed: null,
        message: 'Cursor detected but not signed in. Open Cursor and sign in to your account.',
      };
    }

    const { userId, token } = auth;

    try {
      const json = await this._fetchUsageSummary(userId, token);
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
          message: 'Cursor session expired. Open Cursor and sign in again.',
        };
      }
      console.error('[Cursor] API error:', err.message);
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

module.exports = { CursorProvider };
