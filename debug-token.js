/**
 * PromptMeter — Endpoint Finder v3
 * รัน: node debug-token.js
 */

const { execSync } = require('child_process');

function mask(str) {
  if (!str || str.length < 8) return '(short)';
  return str.slice(0, 12) + '...' + str.slice(-6);
}

// ── อ่าน token จาก Keychain ───────────────────────────────────────────────
let TOKEN = null;
try {
  const raw = execSync(
    `security find-generic-password -s "Claude Code-credentials" -w 2>/dev/null`,
    { timeout: 3000, stdio: ['pipe', 'pipe', 'pipe'] }
  ).toString().trim();

  const json = JSON.parse(raw);
  // path ที่ถูกต้อง: json.claudeAiOauth.accessToken
  TOKEN = json?.claudeAiOauth?.accessToken
       || json?.access_token
       || json?.accessToken
       || json?.token;

  console.log(`\n✅ Token: ${mask(TOKEN)}`);
  console.log(`   refreshToken: ${json?.claudeAiOauth?.refreshToken ? mask(json.claudeAiOauth.refreshToken) : 'none'}`);
  console.log(`   expiresAt: ${json?.claudeAiOauth?.expiresAt || json?.claudeAiOauth?.expires_at || 'unknown'}`);
} catch (e) {
  console.log('✗ Could not read Keychain:', e.message);
  process.exit(1);
}

if (!TOKEN) { console.log('✗ No token found in Keychain blob'); process.exit(1); }

// ── ทดสอบ endpoints ───────────────────────────────────────────────────────
console.log('\n=== Testing endpoints ===\n');

const endpoints = [
  // api.anthropic.com variants
  { url: 'https://api.anthropic.com/api/oauth/usage',           auth: 'bearer', beta: true },
  { url: 'https://api.anthropic.com/api/account_limits_usage',  auth: 'bearer', beta: true },
  { url: 'https://api.anthropic.com/api/account/usage',         auth: 'bearer', beta: true },
  { url: 'https://api.anthropic.com/settings/usage',            auth: 'bearer', beta: false },
  { url: 'https://api.anthropic.com/v1/account/usage',          auth: 'bearer', beta: false },
  // claude.ai variants
  { url: 'https://claude.ai/api/account_limits_usage',          auth: 'session', beta: false },
  { url: 'https://claude.ai/api/account/usage',                 auth: 'session', beta: false },
  { url: 'https://claude.ai/api/settings/usage',                auth: 'session', beta: false },
  { url: 'https://claude.ai/api/organizations/me/usage',        auth: 'session', beta: false },
  { url: 'https://claude.ai/api/oauth/usage',                   auth: 'session', beta: false },
];

for (const ep of endpoints) {
  try {
    let curlCmd;
    if (ep.auth === 'bearer') {
      const betaFlag = ep.beta ? `-H "anthropic-beta: oauth-2025-04-20"` : '';
      curlCmd = `curl -s -o /tmp/pm_resp.json -w "%{http_code}" \
        -H "Authorization: Bearer ${TOKEN}" \
        -H "anthropic-version: 2023-06-01" \
        ${betaFlag} \
        "${ep.url}" 2>/dev/null`;
    } else {
      // Try as session cookie too
      curlCmd = `curl -s -o /tmp/pm_resp.json -w "%{http_code}" \
        -H "Cookie: sessionKey=${TOKEN}" \
        -H "Authorization: Bearer ${TOKEN}" \
        "${ep.url}" 2>/dev/null`;
    }

    const status = execSync(curlCmd, { timeout: 8000, stdio: ['pipe', 'pipe', 'pipe'] }).toString().trim();
    const body = execSync(`cat /tmp/pm_resp.json 2>/dev/null`, { stdio: ['pipe', 'pipe', 'pipe'] }).toString().slice(0, 200);

    const icon = status === '200' ? '✅' : status === '401' ? '🔒' : status === '404' ? '🚫' : status === '429' ? '⚡' : '❓';
    console.log(`${icon} HTTP ${status}  ${ep.url}`);
    if (status === '200') {
      console.log(`   Response: ${body}`);
    } else if (status !== '404') {
      console.log(`   Body: ${body.slice(0, 100)}`);
    }
  } catch (e) {
    console.log(`❓ ERROR  ${ep.url}: ${e.message.slice(0, 60)}`);
  }
}

console.log('\n=== Done ===\n');
