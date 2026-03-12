import axios from 'axios'

const BASE_URL = 'https://generativelanguage.googleapis.com/v1beta'

/**
 * Fetch Gemini model info using either an API key or an OAuth access token.
 * @param {string} credential  - API key (sk-...) or OAuth access_token (ya29...)
 * @param {'apikey'|'oauth'}  authType
 */
export async function fetchGeminiUsage(credential, authType = 'apikey') {
  const config = authType === 'oauth'
    ? { headers: { Authorization: `Bearer ${credential}` } }
    : { params: { key: credential } }

  const response = await axios.get(`${BASE_URL}/models`, {
    ...config,
    timeout: 10_000,
  })

  const models = (response.data.models || []).filter(
    (m) => m.supportedGenerationMethods?.includes('generateContent')
  )

  const topModel = models.find((m) => m.name.includes('gemini-2'))
    || models.find((m) => m.name.includes('gemini-1.5'))
    || models[0]

  const displayName = topModel
    ? topModel.displayName || topModel.name.split('/').pop()
    : 'Gemini'

  return {
    connected:  true,
    modelCount: models.length,
    topModel:   displayName,
  }
}
