import React from 'react';

function StatusFooter({ lastRefresh, isRefreshing, worstPercent, theme }) {
  const formatTime = (date) => {
    if (!date) return 'Never';
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
  };

  const getOverallStatus = (p) => {
    if (p >= 80) return { label: 'Critical Usage', className: 'critical' };
    if (p >= 50) return { label: 'Moderate Usage', className: 'caution' };
    return { label: 'All Good', className: 'safe' };
  };

  const overall = getOverallStatus(worstPercent);

  return (
    <div className="status-footer">
      <div className="footer-left">
        <div className={`pulse-dot ${isRefreshing ? 'refreshing' : overall.className}`} />
        <span className="footer-status">{isRefreshing ? 'Refreshing...' : overall.label}</span>
      </div>
      <div className="footer-right">
        <span className="footer-time">
          {isRefreshing ? '...' : formatTime(lastRefresh)}
        </span>
      </div>
    </div>
  );
}

export default StatusFooter;
