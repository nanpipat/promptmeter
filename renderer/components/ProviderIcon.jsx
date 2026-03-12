/** Inline SVG icons for each AI provider. All sized 32×32 by default. */

export default function ProviderIcon({ provider, size = 32 }) {
  const s = size
  const r = Math.round(s * 0.28)

  switch (provider) {
    case 'openai':
      return (
        <svg width={s} height={s} viewBox="0 0 32 32" fill="none">
          <rect width="32" height="32" rx={r} fill="#10a37f"/>
          <path d="M21.5 10.2a5.3 5.3 0 0 0-5.1-1.3 5.3 5.3 0 0 0-3.6 3.1 4.4 4.4 0 0 0-2.9 2.1 4.4 4.4 0 0 0 .5 5 4.4 4.4 0 0 0 .4 4.1 4.5 4.5 0 0 0 5 1.8 4.4 4.4 0 0 0 3 1.1 5.3 5.3 0 0 0 5-3.6 4.4 4.4 0 0 0 2.9-2.1 4.4 4.4 0 0 0-.5-5 4.4 4.4 0 0 0-.4-4.1 4.5 4.5 0 0 0-4.3-1.1Zm-2.8 14.3a3.3 3.3 0 0 1-2.1-.7l.1-.1 3.5-2a.4.4 0 0 0 .2-.4v-5l1.5.9v4a3.3 3.3 0 0 1-3.2 3.3Zm-7-3a3.3 3.3 0 0 1-.4-2.2l.1.1 3.5 2a.4.4 0 0 0 .4 0l4.3-2.5v1.8l-3.5 2A3.3 3.3 0 0 1 11.7 21.5Zm-.9-7.7a3.3 3.3 0 0 1 1.7-1.5v4.2a.4.4 0 0 0 .2.4l4.3 2.5-1.5.9-3.5-2a3.3 3.3 0 0 1-1.2-4.5Zm11.5 2.8-4.3-2.5 1.5-.9 3.5 2a3.3 3.3 0 0 1-.5 5.4v-4.2a.4.4 0 0 0-.2-.3Zm1.5-2.2-.1-.1-3.5-2a.4.4 0 0 0-.4 0l-4.3 2.5v-1.8l3.5-2a3.3 3.3 0 0 1 4.8 3.4Zm-9.4 3.1-1.5-.9v-4a3.3 3.3 0 0 1 5.4-2.5l-.1.1-3.5 2a.4.4 0 0 0-.2.4l-.1 4.9Zm.8-1.8 1.9-1.1 1.9 1.1v2.2l-1.9 1.1-1.9-1.1V15.7Z" fill="white"/>
        </svg>
      )

    case 'anthropic':
    case 'claude_code':
    case 'claude_code_quota':
      return (
        <svg width={s} height={s} viewBox="0 0 32 32" fill="none">
          <rect width="32" height="32" rx={r} fill="#D97757"/>
          <path d="M19.1 8h-2.8L11 24h2.9l1.1-3h6l1.1 3H25L19.1 8Zm-3.2 10.5 2.1-6 2.1 6h-4.2Z" fill="white"/>
        </svg>
      )

    case 'gemini':
      return (
        <svg width={s} height={s} viewBox="0 0 32 32" fill="none">
          <rect width="32" height="32" rx={r} fill="#1a73e8"/>
          {/* Gemini star shape */}
          <path d="M16 7 C16 7 17.5 13 22 16 C17.5 19 16 25 16 25 C16 25 14.5 19 10 16 C14.5 13 16 7 16 7Z" fill="white"/>
        </svg>
      )

    case 'codex':
      return (
        <svg width={s} height={s} viewBox="0 0 32 32" fill="none">
          <rect width="32" height="32" rx={r} fill="#0f0f0f"/>
          {/* Terminal prompt */}
          <path d="M8 12 L13 16 L8 20" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
          <path d="M15 20 L24 20" stroke="white" strokeWidth="2" strokeLinecap="round"/>
        </svg>
      )

    case 'openrouter':
      return (
        <svg width={s} height={s} viewBox="0 0 32 32" fill="none">
          <rect width="32" height="32" rx={r} fill="#6366f1"/>
          <circle cx="16" cy="16" r="5.5" stroke="white" strokeWidth="2" fill="none"/>
          <path d="M16 10.5V8.5M16 23.5v-2M10.5 16H8.5M23.5 16h-2M12 12l-1.5-1.5M21.5 21.5L20 20M12 20l-1.5 1.5M21.5 10.5L20 12" stroke="white" strokeWidth="1.5" strokeLinecap="round"/>
        </svg>
      )

    case 'cursor':
      return (
        <svg width={s} height={s} viewBox="0 0 32 32" fill="none">
          <rect width="32" height="32" rx={r} fill="#1c1c1c"/>
          <path d="M16 7L25 16L16 25L7 16Z" fill="none" stroke="white" strokeWidth="1.8"/>
          <path d="M16 11.5L20.5 16L16 20.5L11.5 16Z" fill="white"/>
        </svg>
      )

    case 'windsurf':
      return (
        <svg width={s} height={s} viewBox="0 0 32 32" fill="none">
          <rect width="32" height="32" rx={r} fill="#06b6d4"/>
          <path d="M8 22 Q13 9 23 8 Q19 16 23 22 Q16 19 8 22Z" fill="white" opacity="0.95"/>
        </svg>
      )

    case 'copilot':
      return (
        <svg width={s} height={s} viewBox="0 0 32 32" fill="none">
          <rect width="32" height="32" rx={r} fill="#24292e"/>
          <circle cx="13" cy="14" r="3" fill="white"/>
          <circle cx="19" cy="14" r="3" fill="white"/>
          <path d="M10 20 Q16 26 22 20" stroke="white" strokeWidth="2" fill="none" strokeLinecap="round"/>
        </svg>
      )

    default:
      return (
        <svg width={s} height={s} viewBox="0 0 32 32" fill="none">
          <rect width="32" height="32" rx={r} fill="#3f3f46"/>
          <text x="16" y="21" textAnchor="middle" fill="white" fontSize="13" fontWeight="bold" fontFamily="system-ui">
            {(provider?.[0] ?? '?').toUpperCase()}
          </text>
        </svg>
      )
  }
}
