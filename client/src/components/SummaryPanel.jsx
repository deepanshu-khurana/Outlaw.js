export default function SummaryPanel({ report }) {
  if (!report) return null;

  const { summary, tech_stack, scan_duration_seconds, target_url } = report;

  const statCards = [
    { label: 'TOTAL', value: summary?.total || 0, color: 'text-outlaw-accent', bg: 'bg-outlaw-accent/10', border: 'border-outlaw-accent/30' },
    { label: 'HIGH', value: summary?.high || 0, color: 'text-severity-high', bg: 'bg-red-500/10', border: 'border-red-500/30' },
    { label: 'MEDIUM', value: summary?.medium || 0, color: 'text-severity-medium', bg: 'bg-amber-500/10', border: 'border-amber-500/30' },
    { label: 'LOW', value: summary?.low || 0, color: 'text-severity-low', bg: 'bg-cyan-500/10', border: 'border-cyan-500/30' },
  ];

  return (
    <div className="bg-outlaw-surface border border-outlaw-border rounded-lg p-5 glow-border">
      {/* Header */}
      <div className="flex items-center gap-2 mb-4">
        <span className="text-outlaw-accent text-lg">📊</span>
        <h2 className="text-sm font-mono font-semibold text-outlaw-accent tracking-wider uppercase">
          Intel Summary
        </h2>
        <div className="flex-1 h-px bg-gradient-to-r from-outlaw-accent/30 to-transparent ml-2" />
      </div>

      {/* Target Info */}
      <div className="mb-4 bg-outlaw-bg border border-outlaw-border rounded-md p-3">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[10px] font-mono text-outlaw-muted uppercase tracking-wider">Target</span>
            <p className="text-xs font-mono text-outlaw-accent mt-0.5 break-all">{target_url}</p>
          </div>
          <div className="text-right">
            <span className="text-[10px] font-mono text-outlaw-muted uppercase tracking-wider">Duration</span>
            <p className="text-xs font-mono text-green-400 mt-0.5">{scan_duration_seconds}s</p>
          </div>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-4 gap-2 mb-4">
        {statCards.map((stat) => (
          <div
            key={stat.label}
            className={`text-center p-3 rounded-md border ${stat.bg} ${stat.border}`}
          >
            <p className={`text-xl font-bold font-mono ${stat.color}`}>
              {stat.value}
            </p>
            <p className="text-[9px] font-mono text-outlaw-muted tracking-wider mt-0.5">
              {stat.label}
            </p>
          </div>
        ))}
      </div>

      {/* Tech Stack */}
      {tech_stack && tech_stack.length > 0 && (
        <div>
          <span className="text-[10px] font-mono text-outlaw-muted uppercase tracking-wider">
            Detected Technologies
          </span>
          <div className="flex flex-wrap gap-1.5 mt-2">
            {tech_stack.map((tech, i) => (
              <span
                key={i}
                className="text-[10px] font-mono bg-outlaw-accent/10 text-outlaw-accent-glow 
                           border border-outlaw-accent/20 rounded px-2 py-0.5"
              >
                {tech}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Breakdown by type */}
      {summary?.by_type && Object.keys(summary.by_type).length > 0 && (
        <div className="mt-4">
          <span className="text-[10px] font-mono text-outlaw-muted uppercase tracking-wider">
            Breakdown by Type
          </span>
          <div className="mt-2 space-y-1.5">
            {Object.entries(summary.by_type).map(([type, count]) => (
              <div key={type} className="flex items-center justify-between bg-outlaw-bg rounded px-3 py-1.5">
                <span className="text-xs font-mono text-outlaw-muted">{type}</span>
                <span className="text-xs font-mono font-bold text-outlaw-text">{count}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
