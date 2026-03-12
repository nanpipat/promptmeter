import axios from 'axios'

const BASE_URL = 'https://openrouter.ai/api/v1'

/**
 * Fetch usage and credit balance from OpenRouter.
 * Docs: https://openrouter.ai/docs#limits
 *
 * @param {string} apiKey
 * @returns {Promise<{cost: number, credits: number, limit: number|null}>}
 */
export async function fetchOpenRouterUsage(apiKey) {
  const [creditsRes, generationsRes] = await Promise.all([
    // Credits / balance endpoint
    axios.get(`${BASE_URL}/auth/key`, {
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      timeout: 10_000,
    }),
    // Generation stats for today
    axios.get(`${BASE_URL}/generation`, {
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      params: {
        limit: 100,
      },
      timeout: 10_000,
    }),
  ])

  const keyData = creditsRes.data?.data || {}
  const generations = generationsRes.data?.data || []

  // Today's cost from generation log
  const today = new Date().toISOString().split('T')[0]
  const todayCost = generations
    .filter((g) => g.created_at?.startsWith(today))
    .reduce((sum, g) => sum + (g.total_cost || 0), 0)

  return {
    cost: parseFloat(todayCost.toFixed(4)),
    credits: keyData.limit_remaining || null,
    limit: keyData.limit || null,
  }
}

/**
 * Returns mock data for development/testing when no API key is set.
 */
export function getMockOpenRouterUsage() {
  return {
    cost: 3.21,
    credits: 16.79,
    limit: 20.0,
  }
}
