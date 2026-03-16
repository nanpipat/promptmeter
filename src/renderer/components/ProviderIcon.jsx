import React from 'react';

const icons = {
  claude: (size) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path
        d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z"
        fill="#D97706"
        opacity="0.15"
      />
      <path
        d="M15.5 8.5c-1.5-1-3.5-1-5 0L8 10.5v3l2.5 2c1.5 1 3.5 1 5 0L18 13.5v-3L15.5 8.5z"
        fill="#D97706"
      />
      <circle cx="12" cy="12" r="1.5" fill="white" />
    </svg>
  ),

  cursor: (size) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <rect x="2" y="2" width="20" height="20" rx="5" fill="#000" opacity="0.15" />
      <path
        d="M7 5l10 7-10 7V5z"
        fill="#000"
        stroke="#333"
        strokeWidth="0.5"
      />
    </svg>
  ),

  codex: (size) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="10" fill="#10a37f" opacity="0.15" />
      <path
        d="M12 2a10 10 0 100 20 10 10 0 000-20zm0 3a7 7 0 110 14 7 7 0 010-14z"
        fill="#10a37f"
        opacity="0.3"
      />
      <path
        d="M12 7v5l3 3"
        stroke="#10a37f"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
};

function ProviderIcon({ provider, size = 20 }) {
  const render = icons[provider];
  if (!render) {
    return (
      <div
        style={{
          width: size,
          height: size,
          borderRadius: '50%',
          background: 'rgba(255,255,255,0.1)',
        }}
      />
    );
  }
  return <div className="provider-icon">{render(size)}</div>;
}

export default ProviderIcon;
