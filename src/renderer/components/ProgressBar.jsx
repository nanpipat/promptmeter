import React, { useEffect, useState } from 'react';

function ProgressBar({ percent = 0 }) {
  const [animatedPercent, setAnimatedPercent] = useState(0);

  useEffect(() => {
    // Animate on mount/update
    const timer = setTimeout(() => setAnimatedPercent(percent), 50);
    return () => clearTimeout(timer);
  }, [percent]);

  // Dynamic color based on usage
  const getGradient = (p) => {
    if (p >= 80) return 'linear-gradient(90deg, #ef4444, #f87171)';
    if (p >= 50) return 'linear-gradient(90deg, #f59e0b, #fbbf24)';
    return 'linear-gradient(90deg, #10b981, #34d399)';
  };

  const getGlowColor = (p) => {
    if (p >= 80) return 'rgba(239, 68, 68, 0.4)';
    if (p >= 50) return 'rgba(245, 158, 11, 0.3)';
    return 'rgba(16, 185, 129, 0.3)';
  };

  const getStatusLabel = (p) => {
    if (p >= 80) return 'Critical';
    if (p >= 50) return 'Caution';
    return 'Safe';
  };

  return (
    <div className="progress-bar-container">
      <div className="progress-track">
        <div
          className={`progress-fill ${percent >= 80 ? 'critical-pulse' : ''}`}
          style={{
            width: `${Math.min(animatedPercent, 100)}%`,
            background: getGradient(percent),
            boxShadow: `0 0 8px ${getGlowColor(percent)}`,
          }}
        />
      </div>
      <div className="progress-meta">
        <span className={`progress-percent status-${percent >= 80 ? 'critical' : percent >= 50 ? 'caution' : 'safe'}`}>
          {percent}%
        </span>
        <span className={`progress-status status-${percent >= 80 ? 'critical' : percent >= 50 ? 'caution' : 'safe'}`}>
          {getStatusLabel(percent)}
        </span>
      </div>
    </div>
  );
}

export default ProgressBar;
