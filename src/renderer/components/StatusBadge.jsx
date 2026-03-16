import React from 'react';

function StatusBadge({ status, percentUsed }) {
  if (status === 'disconnected') {
    return <span className="status-badge disconnected">Offline</span>;
  }
  if (status === 'error') {
    return <span className="status-badge error">Error</span>;
  }
  if (status === 'local-only') {
    return <span className="status-badge local">Local</span>;
  }

  if (percentUsed === null || percentUsed === undefined) {
    return <span className="status-badge neutral">--</span>;
  }

  if (percentUsed >= 80) {
    return <span className="status-badge critical">{percentUsed}%</span>;
  }
  if (percentUsed >= 50) {
    return <span className="status-badge caution">{percentUsed}%</span>;
  }
  return <span className="status-badge safe">{percentUsed}%</span>;
}

export default StatusBadge;
