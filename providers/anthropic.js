import axios from 'axios'

const BASE_URL = 'https://api.anthropic.com/v1'

/**
 * Fetch usage from Anthropic API.
 * Anthropic doesn't have a public usage endpoint yet (as of 2025),
 * so this integration estimates usage from the spend endpoint when available,
 * or returns message quota info from user account.
 *
 * @param {string} apiKey
 * @returns {Promise<{cost: number, messages: number, limit: number|null}>}
 */
export async function fetchAnthropicUsage(apiKey) {
  // Attempt to get usage from Anthropic's usage reporting endpoint
  // This is a best-effort call; endpoint availability may vary
  const response = await axios.get(`${BASE_URL}/usage`, {
    headers: {
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'Content-Type': 'application/json',
    },
    timeout: 10_000,
  })

  const data = response.data

  // Normalize response (schema may evolve)
  const inputTokens = data.input_tokens || 0
  const outputTokens = data.output_tokens || 0
  const totalTokens = inputTokens + outputTokens

  // Claude 3.5 Sonnet pricing approximation: $3/1M input, $15/1M output
  const costUsd =
    (inputTokens / 1_000_000) * 3.0 + (outputTokens / 1_000_000) * 15.0

  return {
    tokens: totalTokens,
    cost: parseFloat(costUsd.toFixed(4)),
    messages: data.message_count || null,
    limit: data.message_limit || null,
  }
}

/**
 * Returns mock data for development/testing when no API key is set.
 */
export function getMockAnthropicUsage() {
  return {
    tokens: 120_000,
    cost: 6.00,
    messages: 34,
    limit: 100,
  }
}
