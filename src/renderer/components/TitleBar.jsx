import React from 'react';
import Logo from './Logo';

function TitleBar({ onClose, onQuit, onRefresh, isRefreshing, theme }) {
  return (
    <div className="title-bar">
      <div className="title-bar-left">
        <Logo size={24} />
        <span className="title-text">PromptMeter</span>
        <span className="title-version">v1.0</span>
      </div>
      <div className="title-bar-right">
        <button
          className={`icon-btn refresh-btn ${isRefreshing ? 'spinning' : ''}`}
          onClick={onRefresh}
          title="Refresh all"
          disabled={isRefreshing}
        >
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
            <path
              d="M13.65 2.35A8 8 0 1 0 16 8h-2a6 6 0 1 1-1.76-4.24L10 6h6V0l-2.35 2.35z"
              fill="currentColor"
            />
          </svg>
        </button>
        <button className="icon-btn close-btn" onClick={onClose} title="Close">
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
            <path
              d="M1 1l10 10M11 1L1 11"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
        </button>
      </div>
    </div>
  );
}

export default TitleBar;
