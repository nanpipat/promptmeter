import React, { useState } from 'react';
import ProgressBar from './ProgressBar';
import ProviderIcon from './ProviderIcon';
import StatusBadge from './StatusBadge';

function ProviderCard({ provider, theme }) {
  const [expanded, setExpanded] = useState(true);

  const {
    name,
    icon,
    status,
    limits = [],
    percentUsed,
    plan,
    message,
    localStats,
    resetDate,
  } = provider;

  const isDisconnected = status === 'disconnected';
  const isError = status === 'error';

  return (
    <div className={`provider-card ${isDisconnected ? 'disconnected' : ''}`}>
      <div className="provider-header" onClick={() => setExpanded(!expanded)}>
        <div className="provider-header-left">
          <ProviderIcon provider={icon} size={20} />
          <span className="provider-name">{name}</span>
          {plan && <span className="plan-badge">{plan}</span>}
        </div>
        <div className="provider-header-right">
          <StatusBadge status={status} percentUsed={percentUsed} />
          <span className={`chevron ${expanded ? 'expanded' : ''}`}>
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
              <path d="M2 3.5L5 6.5L8 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </div>
      </div>

      {expanded && (
        <div className="provider-body">
          {isDisconnected || isError ? (
            <div className="provider-message">
              <span className="message-icon">{isError ? '⚠' : '○'}</span>
              <span>{message || (isError ? provider.error : 'Service not detected')}</span>
            </div>
          ) : (
            <>
              {/* Limits with progress bars — shown for both 'connected' and 'local-only' */}
              {limits.map((limit, idx) => (
                <div key={idx} className="limit-row">
                  <div className="limit-header">
                    <span className="limit-label">
                      {limit.label}
                      {limit.isEstimate && (
                        <span className="estimate-tag" title="Based on local conversation count">est.</span>
                      )}
                    </span>
                    <span className="limit-value">
                      {limit.unlimited ? (
                        <>{limit.used} <span className="unlimited-tag">unlimited</span></>
                      ) : limit.isCost ? (
                        <>{limit.used} / {limit.total}</>
                      ) : limit.total !== null ? (
                        <>{typeof limit.used === 'number' ? limit.used.toLocaleString() : limit.used} / {limit.total.toLocaleString()}</>
                      ) : (
                        <>{typeof limit.used === 'number' ? limit.used.toLocaleString() : limit.used}</>
                      )}
                    </span>
                  </div>
                  {!limit.unlimited && limit.percentUsed !== null && (
                    <ProgressBar percent={limit.percentUsed} />
                  )}
                  {limit.resetAt && (
                    <div className="reset-info">Resets {formatTimeUntil(limit.resetAt)}</div>
                  )}
                </div>
              ))}

              {/* Info message shown below limits (e.g. "run claude login") */}
              {message && (
                <div className="provider-message subtle">
                  <span className="message-icon">ℹ</span>
                  <span>{message}</span>
                </div>
              )}

              {/* Local stats footer */}
              {localStats && (
                <div className="local-stats">
                  <div className="stat-row">
                    <span className="stat-label">Today</span>
                    <span className="stat-value">{localStats.todayConversations} conversations</span>
                  </div>
                  <div className="stat-row">
                    <span className="stat-label">Total</span>
                    <span className="stat-value">{localStats.totalConversations} conversations</span>
                  </div>
                </div>
              )}

              {resetDate && (
                <div className="reset-info bottom-reset">
                  Resets {formatTimeUntil(resetDate)}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

function formatTimeUntil(dateStr) {
  const target = new Date(dateStr);
  const now = new Date();
  const diffMs = target - now;

  if (diffMs < 0) return 'soon';

  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  const days = Math.floor(hours / 24);

  if (days > 0) return `in ${days}d ${hours % 24}h`;
  if (hours > 0) return `in ${hours}h ${Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60))}m`;

  const mins = Math.floor(diffMs / (1000 * 60));
  return `in ${mins}m`;
}

export default ProviderCard;
