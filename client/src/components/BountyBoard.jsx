export default function BountyBoard({ vulnerabilities }) {
  if (!vulnerabilities || vulnerabilities.length === 0) return null;

  const severityConfig = {
    High: {
      border: 'border-l-severity-high',
      badge: 'bg-red-500/20 text-red-400 border-red-500/30',
      icon: '🔴',
    },
    Medium: {
      border: 'border-l-severity-medium',
      badge: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
      icon: '🟡',
    },
    Low: {
      border: 'border-l-severity-low',
      badge: 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30',
      icon: '🔵',
    },
  };

  // Sort: High → Medium → Low
  const sortOrder = { High: 0, Medium: 1, Low: 2 };
  const sorted = [...vulnerabilities].sort(
    (a, b) => (sortOrder[a.severity] ?? 3) - (sortOrder[b.severity] ?? 3)
  );

  return (
    <div className="bg-outlaw-surface border border-outlaw-border rounded-lg p-5 glow-border">
      {/* Header */}
      <div className="flex items-center gap-2 mb-4">
        <span className="text-outlaw-accent text-lg">🎯</span>
        <h2 className="text-sm font-mono font-semibold text-outlaw-accent tracking-wider uppercase">
          Bounty Board
        </h2>
        <div className="flex-1 h-px bg-gradient-to-r from-outlaw-accent/30 to-transparent ml-2" />
        <span className="text-xs font-mono text-outlaw-muted bg-outlaw-bg px-2 py-0.5 rounded border border-outlaw-border">
          {vulnerabilities.length} FINDING{vulnerabilities.length !== 1 ? 'S' : ''}
        </span>
      </div>

      {/* Vulnerability Cards */}
      <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
        {sorted.map((vuln, i) => {
          const config = severityConfig[vuln.severity] || severityConfig.Low;
          return (
            <div
              key={i}
              className={`bg-outlaw-bg border border-outlaw-border rounded-md p-4 
                         border-l-[3px] ${config.border}
                         animate-slide-up hover:border-outlaw-accent/30 transition-colors duration-200`}
              style={{ animationDelay: `${i * 50}ms` }}
            >
              {/* Card Header */}
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm">{config.icon}</span>
                  <span className="font-mono font-semibold text-sm text-outlaw-text">
                    {vuln.type}
                  </span>
                </div>
                <span className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded border ${config.badge}`}>
                  {vuln.severity}
                </span>
              </div>

              {/* Description */}
              <p className="text-xs text-outlaw-muted leading-relaxed mb-2">
                {vuln.description}
              </p>

              {/* Evidence */}
              {vuln.evidence && (
                <div className="mt-2 bg-outlaw-surface border border-outlaw-border rounded p-2">
                  <span className="text-[10px] font-mono text-outlaw-muted uppercase tracking-wider">
                    Evidence:
                  </span>
                  <p className="text-[11px] font-mono text-outlaw-accent/80 mt-0.5 break-all">
                    {vuln.evidence}
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
