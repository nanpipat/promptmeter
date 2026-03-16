import React from 'react';

function Logo({ size = 32 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="logoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#6366f1" />
          <stop offset="50%" stopColor="#8b5cf6" />
          <stop offset="100%" stopColor="#a78bfa" />
        </linearGradient>
        <linearGradient id="barGrad1" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#34d399" />
          <stop offset="100%" stopColor="#6ee7b7" />
        </linearGradient>
        <linearGradient id="barGrad2" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#fcd34d" />
        </linearGradient>
        <linearGradient id="barGrad3" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#f87171" />
          <stop offset="100%" stopColor="#fca5a5" />
        </linearGradient>
      </defs>
      {/* Background rounded rect */}
      <rect x="4" y="4" width="56" height="56" rx="14" fill="url(#logoGrad)" />
      {/* Meter bars */}
      <rect x="14" y="18" width="28" height="5" rx="2.5" fill="url(#barGrad1)" opacity="0.95" />
      <rect x="14" y="27" width="22" height="5" rx="2.5" fill="url(#barGrad2)" opacity="0.95" />
      <rect x="14" y="36" width="32" height="5" rx="2.5" fill="url(#barGrad3)" opacity="0.95" />
      {/* Bar track backgrounds */}
      <rect x="14" y="18" width="36" height="5" rx="2.5" fill="white" opacity="0.15" />
      <rect x="14" y="27" width="36" height="5" rx="2.5" fill="white" opacity="0.15" />
      <rect x="14" y="36" width="36" height="5" rx="2.5" fill="white" opacity="0.15" />
      {/* Speedometer needle */}
      <circle cx="42" cy="48" r="2" fill="white" opacity="0.9" />
      <path d="M42 48 L48 20" stroke="white" strokeWidth="1.5" strokeLinecap="round" opacity="0.7" />
    </svg>
  );
}

export default Logo;
