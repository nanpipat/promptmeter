import axios from 'axios'

const BASE_URL = 'https://api.openai.com/v1'

/**
 * Fetch today's usage (cost + tokens) from the OpenAI API.
 * Docs: https://platform.openai.com/docs/api-reference/usage
 *
 * @param {string} apiKey
 * @returns {Promise<{cost: number, tokens: number}>}
 */
export async function fetchOpenAIUsage(apiKey) {
  const today = new Date()
  const dateStr = today.toISOString().split('T')[0] // YYYY-MM-DD

  const response = await axios.get(`${BASE_URL}/usage`, {
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    params: {
      date: dateStr,
    },
    timeout: 10_000,
  })

  const data = response.data

  // Sum prompt + completion tokens across all models
  const totalTokens = (data.data || []).reduce((sum, entry) => {
    return sum + (entry.n_context_tokens_total || 0) + (entry.n_generated_tokens_total || 0)
  }, 0)

  // Cost: OpenAI returns this in cents from some endpoints, adjust as needed
  // The /v1/usage endpoint provides token counts; cost is approximated from billing
  const costUsd = totalTokens / 1_000_000 * 3.0 // rough blended estimate

  return {
    tokens: totalTokens,
    cost: parseFloat(costUsd.toFixed(4)),
  }
}

/**
 * Returns mock data for development/testing when no API key is set.
 */
export function getMockOpenAIUsage() {
  return {
    tokens: 284_500,
    cost: 9.21,
  }
}
