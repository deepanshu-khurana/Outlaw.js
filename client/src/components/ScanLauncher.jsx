import { useState } from 'react';

export default function ScanLauncher({ onScan, isScanning }) {
  const [url, setUrl] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!url.trim() || isScanning) return;
    onScan(url.trim());
  };

  return (
    <div className="bg-outlaw-surface border border-outlaw-border rounded-lg p-5 glow-border">
      {/* Header */}
      <div className="flex items-center gap-2 mb-4">
        <span className="text-outlaw-accent text-lg">⌘</span>
        <h2 className="text-sm font-mono font-semibold text-outlaw-accent tracking-wider uppercase">
          Deploy Scan
        </h2>
        <div className="flex-1 h-px bg-gradient-to-r from-outlaw-accent/30 to-transparent ml-2" />
      </div>

      {/* Scan Form */}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="relative">
          <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
            <span className="text-outlaw-muted font-mono text-sm">TARGET://</span>
          </div>
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="Enter target URL..."
            disabled={isScanning}
            className="w-full bg-outlaw-bg border border-outlaw-border rounded-md pl-[105px] pr-4 py-3 
                       font-mono text-sm text-outlaw-text placeholder-slate-600
                       focus:outline-none focus:border-outlaw-accent focus:ring-1 focus:ring-outlaw-accent/40
                       disabled:opacity-50 disabled:cursor-not-allowed
                       transition-all duration-200"
          />
        </div>

        <button
          type="submit"
          disabled={!url.trim() || isScanning}
          className="w-full relative overflow-hidden bg-gradient-to-r from-outlaw-accent-dim to-outlaw-accent
                     text-white font-mono font-semibold text-sm tracking-wider uppercase py-3 px-6 rounded-md
                     hover:from-outlaw-accent hover:to-outlaw-accent-glow
                     disabled:opacity-40 disabled:cursor-not-allowed
                     transition-all duration-300 group"
        >
          {isScanning ? (
            <span className="flex items-center justify-center gap-2">
              <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              SCAN IN PROGRESS...
            </span>
          ) : (
            <span className="flex items-center justify-center gap-2">
              <span>⚡</span>
              DEPLOY SCAN
            </span>
          )}

          {/* Hover glow effect */}
          {!isScanning && (
            <span className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          )}
        </button>
      </form>

      {/* Quick info */}
      <div className="mt-3 flex items-center gap-4 text-[10px] font-mono text-outlaw-muted">
        <span className="flex items-center gap-1">
          <span className="w-1 h-1 rounded-full bg-outlaw-accent" />
          RECON
        </span>
        <span className="flex items-center gap-1">
          <span className="w-1 h-1 rounded-full bg-severity-medium" />
          XSS
        </span>
        <span className="flex items-center gap-1">
          <span className="w-1 h-1 rounded-full bg-severity-high" />
          SQLi
        </span>
        <span className="flex items-center gap-1">
          <span className="w-1 h-1 rounded-full bg-severity-low" />
          HEADERS
        </span>
      </div>
    </div>
  );
}
