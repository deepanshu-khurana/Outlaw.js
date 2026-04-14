import { useState } from 'react';

export default function Navbar({ connectionStatus }) {
  return (
    <nav className="border-b border-outlaw-border bg-outlaw-surface/80 backdrop-blur-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Branding */}
          <div className="flex items-center gap-3">
            <div className="relative">
              <span className="text-2xl">⚡</span>
              <span className="absolute -top-1 -right-1 w-2 h-2 bg-outlaw-accent rounded-full animate-pulse-glow" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-wider">
                <span className="text-outlaw-accent glow-text">OUTLAW</span>
                <span className="text-outlaw-muted">.JS</span>
              </h1>
              <p className="text-[10px] text-outlaw-muted tracking-[0.3em] uppercase -mt-1">
                Vigilante Dashboard
              </p>
            </div>
          </div>

          {/* Status Indicators */}
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2 text-xs font-mono text-outlaw-muted bg-outlaw-bg px-3 py-1.5 rounded border border-outlaw-border">
              <span className={`w-1.5 h-1.5 rounded-full ${
                connectionStatus === 'connected' ? 'bg-green-400 animate-pulse' :
                connectionStatus === 'connecting' ? 'bg-amber-400 animate-pulse' :
                'bg-red-400'
              }`} />
              <span className="uppercase tracking-wider">
                {connectionStatus === 'connected' ? 'WS:LINKED' :
                 connectionStatus === 'connecting' ? 'WS:LINKING' :
                 'WS:OFFLINE'}
              </span>
            </div>

            <div className="hidden md:flex items-center gap-2 text-xs font-mono text-outlaw-muted bg-outlaw-bg px-3 py-1.5 rounded border border-outlaw-border">
              <span className="text-outlaw-accent">v1.0.0</span>
              <span className="text-outlaw-border">|</span>
              <span>SYS:NOMINAL</span>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}
