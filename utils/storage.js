/**
 * Secure credential storage using macOS Keychain via `keytar`.
 *
 * All API keys are stored under the service name 'PromptMeter'
 * with the provided key as the account name.
 *
 * Falls back to in-memory storage in environments where keytar is unavailable
 * (e.g. running in browser dev mode).
 */

// keytar is a native module — loaded via require() so Rollup treats it as external.
// It is only available inside the Electron main process (never in the renderer).
let keytar = null

function getKeytar() {
  if (keytar !== null) return keytar
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    keytar = require('keytar')
  } catch {
    keytar = undefined // unavailable (e.g. dev browser env)
  }
  return keytar
}

const SERVICE_NAME = 'PromptMeter'

// Fallback in-memory store (dev only)
const memStore = new Map()

/**
 * Retrieve a stored credential.
 * @param {string} account
 * @returns {Promise<string|null>}
 */
export async function getCredential(account) {
  const kt = getKeytar()
  if (kt) {
    return kt.getPassword(SERVICE_NAME, account)
  }
  return memStore.get(account) || null
}

/**
 * Store a credential securely.
 * @param {string} account
 * @param {string} password
 */
export async function setCredential(account, password) {
  const kt = getKeytar()
  if (kt) {
    return kt.setPassword(SERVICE_NAME, account, password)
  }
  memStore.set(account, password)
}

/**
 * Delete a stored credential.
 * @param {string} account
 * @returns {Promise<boolean>}
 */
export async function deleteCredential(account) {
  const kt = getKeytar()
  if (kt) {
    return kt.deletePassword(SERVICE_NAME, account)
  }
  memStore.delete(account)
  return true
}
