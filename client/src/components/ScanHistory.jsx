import { useState, useEffect } from 'react';

export default function ScanHistory({ onSelectScan, activeScanId }) {
  const [scans, setScans] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchScans = async () => {
    try {
      const res = await fetch('/api/scans');
      if (res.ok) {
        const data = await res.json();
        setScans(data);
      }
    } catch (err) {
      console.error('Failed to fetch scan history:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchScans();
    // Poll for updates every 15 seconds
    const interval = setInterval(fetchScans, 15000);
    return () => clearInterval(interval);
  }, []);

  // Refresh after a scan completes
  useEffect(() => {
    fetchScans();
  }, [activeScanId]);

  const statusColors = {
    'Completed': 'text-green-400',
    'In Progress': 'text-amber-400',
    'Failed': 'text-red-400',
  };

  const statusIcons = {
    'Completed': '✓',
    'In Progress': '◌',
    'Failed': '✗',
  };

  const formatDate = (dateStr) => {
    const d = new Date(dateStr);
    return d.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const extractDomain = (url) => {
    try {
      return new URL(url).hostname;
    } catch {
      return url;
    }
  };

  return (
    <div className="bg-outlaw-surface border border-outlaw-border rounded-lg p-5 glow-border">
      {/* Header */}
      <div className="flex items-center gap-2 mb-4">
        <span className="text-outlaw-accent text-lg">📁</span>
        <h2 className="text-sm font-mono font-semibold text-outlaw-accent tracking-wider uppercase">
          Scan History
        </h2>
        <div className="flex-1 h-px bg-gradient-to-r from-outlaw-accent/30 to-transparent ml-2" />
      </div>

      {/* List */}
      <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <span className="text-outlaw-muted text-xs font-mono animate-pulse">Loading history...</span>
          </div>
        ) : scans.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-outlaw-muted/50">
            <span className="text-2xl mb-2">🕳️</span>
            <p className="text-[11px] font-mono tracking-wider">NO SCANS RECORDED</p>
          </div>
        ) : (
          scans.map((scan) => (
            <button
              key={scan._id}
              onClick={() => onSelectScan(scan)}
              className={`w-full text-left bg-outlaw-bg border rounded-md p-3 
                         transition-all duration-200 hover:border-outlaw-accent/40
                         ${activeScanId === scan._id 
                           ? 'border-outlaw-accent/60 bg-outlaw-accent/5' 
                           : 'border-outlaw-border'}`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-mono font-semibold text-outlaw-text truncate max-w-[140px]">
                  {extractDomain(scan.targetUrl)}
                </span>
                <span className={`text-[10px] font-mono font-bold ${statusColors[scan.status] || 'text-outlaw-muted'}`}>
                  {statusIcons[scan.status] || '?'} {scan.status?.toUpperCase()}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono text-outlaw-muted">
                  {formatDate(scan.createdAt)}
                </span>
                {scan.summary && (
                  <div className="flex gap-2 text-[9px] font-mono">
                    {scan.summary.high > 0 && (
                      <span className="text-severity-high">{scan.summary.high}H</span>
                    )}
                    {scan.summary.medium > 0 && (
                      <span className="text-severity-medium">{scan.summary.medium}M</span>
                    )}
                    {scan.summary.low > 0 && (
                      <span className="text-severity-low">{scan.summary.low}L</span>
                    )}
                  </div>
                )}
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
}
