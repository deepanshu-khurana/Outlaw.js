import { useEffect, useRef } from 'react';

export default function TerminalFeed({ logs, isScanning }) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  const colorize = (line) => {
    if (line.includes('[OUTLAW]') || line.includes('═'))
      return 'text-outlaw-accent font-bold';
    if (line.includes('[RECON]'))
      return 'text-cyan-400';
    if (line.includes('[XSS]'))
      return 'text-amber-400';
    if (line.includes('[SQLi]'))
      return 'text-red-400';
    if (line.includes('VULNERABLE') || line.includes('⚠'))
      return 'text-red-400 font-bold';
    if (line.includes('complete') || line.includes('Complete'))
      return 'text-green-400';
    return 'text-emerald-400/80';
  };

  return (
    <div className="bg-outlaw-surface border border-outlaw-border rounded-lg overflow-hidden glow-border relative">
      {/* Terminal Header */}
      <div className="flex items-center justify-between px-4 py-2 bg-outlaw-bg border-b border-outlaw-border">
        <div className="flex items-center gap-2">
          <div className="flex gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500/80" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
            <span className="w-2.5 h-2.5 rounded-full bg-green-500/80" />
          </div>
          <span className="text-[10px] font-mono text-outlaw-muted ml-2 tracking-wider uppercase">
            Status Feed — Live Terminal
          </span>
        </div>
        {isScanning && (
          <span className="flex items-center gap-1.5 text-[10px] font-mono text-outlaw-accent">
            <span className="w-1.5 h-1.5 rounded-full bg-outlaw-accent animate-pulse" />
            STREAMING
          </span>
        )}
      </div>

      {/* Scan line effect */}
      {isScanning && <div className="scan-overlay absolute inset-0 pointer-events-none" />}

      {/* Terminal Body */}
      <div className="h-72 overflow-y-auto p-4 font-mono text-xs leading-relaxed">
        {logs.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-outlaw-muted/50">
            <span className="text-3xl mb-2">⌨</span>
            <p className="text-[11px] tracking-wider">AWAITING SCAN DEPLOYMENT...</p>
            <p className="text-[10px] mt-1">Enter a target URL and deploy to begin</p>
          </div>
        ) : (
          logs.map((entry, i) => (
            <div
              key={i}
              className={`animate-fade-in flex gap-2 ${i > 0 ? 'mt-0.5' : ''}`}
            >
              <span className="text-outlaw-muted/40 select-none shrink-0">
                {String(i + 1).padStart(3, '0')}
              </span>
              <span className="text-outlaw-muted/30 select-none">│</span>
              <span className={colorize(entry.line)}>
                {entry.line}
              </span>
            </div>
          ))
        )}

        {/* Blinking cursor */}
        {isScanning && (
          <div className="mt-1 flex gap-2">
            <span className="text-outlaw-muted/40 select-none shrink-0">
              {String(logs.length + 1).padStart(3, '0')}
            </span>
            <span className="text-outlaw-muted/30 select-none">│</span>
            <span className="terminal-cursor text-outlaw-accent" />
          </div>
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
