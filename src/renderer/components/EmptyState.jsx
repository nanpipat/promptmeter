import React from 'react';
import Logo from './Logo';

function EmptyState({ loading = false }) {
  if (loading) {
    return (
      <div className="empty-state">
        <div className="loading-spinner" />
        <p className="empty-text">Loading providers...</p>
      </div>
    );
  }

  return (
    <div className="empty-state">
      <Logo size={48} />
      <p className="empty-text">No providers detected</p>
      <p className="empty-subtext">
        Install Claude Code, Cursor, or Codex CLI to get started.
      </p>
    </div>
  );
}

export default EmptyState;
