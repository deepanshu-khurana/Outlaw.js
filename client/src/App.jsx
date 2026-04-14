import { useState, useEffect, useCallback } from 'react';
import socket from './socket';
import Navbar from './components/Navbar';
import ScanLauncher from './components/ScanLauncher';
import TerminalFeed from './components/TerminalFeed';
import BountyBoard from './components/BountyBoard';
import SummaryPanel from './components/SummaryPanel';
import ScanHistory from './components/ScanHistory';

export default function App() {
  const [scanState, setScanState] = useState('idle'); // idle | scanning | complete | error
  const [logs, setLogs] = useState([]);
  const [report, setReport] = useState(null);
  const [activeScanId, setActiveScanId] = useState(null);
  const [connectionStatus, setConnectionStatus] = useState('connecting');

  // --- Socket.io connection management ---
  useEffect(() => {
    socket.on('connect', () => setConnectionStatus('connected'));
    socket.on('disconnect', () => setConnectionStatus('disconnected'));
    socket.on('connect_error', () => setConnectionStatus('disconnected'));

    return () => {
      socket.off('connect');
      socket.off('disconnect');
      socket.off('connect_error');
    };
  }, []);

  // --- Socket.io scan events ---
  useEffect(() => {
    const handleLog = (data) => {
      setLogs((prev) => [...prev, data]);
    };

    const handleComplete = (data) => {
      setScanState('complete');
      setReport(data.report);
      setLogs((prev) => [
        ...prev,
        { line: '━━━ SCAN COMPLETE ━━━', timestamp: new Date().toISOString() },
      ]);
    };

    const handleError = (data) => {
      setScanState('error');
      setLogs((prev) => [
        ...prev,
        { line: `✗ ERROR: ${data.error}`, timestamp: new Date().toISOString() },
      ]);
    };

    socket.on('scan:log', handleLog);
    socket.on('scan:complete', handleComplete);
    socket.on('scan:error', handleError);

    return () => {
      socket.off('scan:log', handleLog);
      socket.off('scan:complete', handleComplete);
      socket.off('scan:error', handleError);
    };
  }, []);

  // --- Launch scan ---
  const handleScan = useCallback(async (url) => {
    // Reset state
    setScanState('scanning');
    setLogs([
      { line: `[OUTLAW] Initializing scan for: ${url}`, timestamp: new Date().toISOString() },
    ]);
    setReport(null);

    try {
      const res = await fetch('/api/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Scan request failed');
      }

      const data = await res.json();
      const scanId = data.scanId;
      setActiveScanId(scanId);

      // Join the scan room to receive live events
      socket.emit('scan:join', scanId);

      setLogs((prev) => [
        ...prev,
        { line: `[OUTLAW] Scan ID: ${scanId}`, timestamp: new Date().toISOString() },
        { line: `[OUTLAW] WebSocket room joined. Awaiting data stream...`, timestamp: new Date().toISOString() },
      ]);
    } catch (err) {
      setScanState('error');
      setLogs((prev) => [
        ...prev,
        { line: `✗ FAILED: ${err.message}`, timestamp: new Date().toISOString() },
      ]);
    }
  }, []);

  // --- Load historical scan ---
  const handleSelectScan = useCallback((scan) => {
    setActiveScanId(scan._id);
    setScanState('complete');
    setLogs([
      { line: `[ARCHIVE] Loaded historical scan: ${scan.targetUrl}`, timestamp: scan.createdAt },
      { line: `[ARCHIVE] Status: ${scan.status} | Findings: ${scan.summary?.total || 0}`, timestamp: scan.createdAt },
    ]);
    setReport({
      target_url: scan.targetUrl,
      tech_stack: scan.techStack || [],
      vulnerabilities: scan.vulnerabilities || [],
      summary: scan.summary || {},
      scan_duration_seconds: scan.scanDuration || 0,
    });
  }, []);

  const isScanning = scanState === 'scanning';

  return (
    <div className="min-h-screen bg-outlaw-bg">
      <Navbar connectionStatus={connectionStatus} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Column: Controls & Terminal */}
          <div className="lg:col-span-8 space-y-5">
            <ScanLauncher onScan={handleScan} isScanning={isScanning} />
            <TerminalFeed logs={logs} isScanning={isScanning} />

            {/* Bounty Board (below terminal) */}
            {report && <BountyBoard vulnerabilities={report.vulnerabilities} />}
          </div>

          {/* Right Column: Summary & History */}
          <div className="lg:col-span-4 space-y-5">
            {report && <SummaryPanel report={report} />}
            <ScanHistory onSelectScan={handleSelectScan} activeScanId={activeScanId} />
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-outlaw-border mt-8 py-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <span className="text-[10px] font-mono text-outlaw-muted">
            OUTLAW.JS v1.0.0 — Vigilante Dashboard
          </span>
          <span className="text-[10px] font-mono text-outlaw-muted">
            ⚡ BUILT FOR JUSTICE
          </span>
        </div>
      </footer>
    </div>
  );
}
