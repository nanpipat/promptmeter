import axios from 'axios'

/**
 * Fetch Cursor usage via their internal API.
 * Requires the access token from Cursor's local storage.
 *
 * @param {string} accessToken
 * @returns {Promise<{requests: number, limit: number, model: string}>}
 */
export async function fetchCursorUsage(accessToken) {
  const response = await axios.get('https://www.cursor.com/api/usage', {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    timeout: 10_000,
  })

  const data = response.data
  // Cursor returns fast/slow request counts by model
  const fastRequests = data?.['gpt-4']?.numRequests || 0
  const fastLimit = data?.['gpt-4']?.maxRequestUsage || 500
  const model = 'GPT-4'

  return {
    requests: fastRequests,
    limit: fastLimit,
    model,
  }
}

export function getMockCursorUsage() {
  return { requests: 120, limit: 500, model: 'GPT-4' }
}
