import { useState, useEffect } from 'react';
import Sidebar, { type TabId } from './components/Sidebar';
import MusicPlayer from './components/MusicPlayer';
import DBMSDashboard from './components/DBMSDashboard';
import SQLConsole from './components/SQLConsole';
import ProceduresTransactions from './components/ProceduresTransactions';
import SQLAssignmentViewer from './components/SQLAssignmentViewer';
import { db } from './lib/DatabaseEngine';
import type { SqlLog } from './lib/DatabaseEngine';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('player');
  const [logs, setLogs] = useState<SqlLog[]>([]);
  const [, forceUpdate] = useState(0);

  useEffect(() => {
    const unsub = db.subscribe(() => {
      setLogs([...db.sqlLogs]);
      forceUpdate(n => n + 1);
    });
    return unsub;
  }, []);

  const renderContent = () => {
    switch (activeTab) {
      case 'player':
        return <MusicPlayer dbInstance={db} logs={logs} />;
      case 'dashboard':
        return <DBMSDashboard dbInstance={db} />;
      case 'console':
        return <SQLConsole dbInstance={db} />;
      case 'procedures':
        return <ProceduresTransactions dbInstance={db} />;
      case 'assignment':
        return <SQLAssignmentViewer />;
      default:
        return null;
    }
  };

  const PAGE_TITLES: Record<TabId, string> = {
    player: 'Music Player',
    dashboard: 'DBMS Dashboard',
    console: 'SQL Console',
    procedures: 'Stored Procedures & Transactions',
    assignment: 'SQL Assignment Viewer',
  };

  return (
    <div className="app-shell">
      <Sidebar activeTab={activeTab} onTabChange={setActiveTab} dbInstance={db} />
      <div className="main-content">
        {/* Top bar */}
        <div style={{
          padding: '12px 24px',
          borderBottom: 'var(--glass-border)',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          background: 'rgba(0,0,0,0.15)',
          flexShrink: 0
        }}>
          <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)' }}>
            {PAGE_TITLES[activeTab]}
          </span>
          <span style={{ fontSize: '11px', color: 'var(--text-muted)', marginLeft: 'auto' }}>
            SonicBase DBMS • {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
          </span>
          <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--accent-green)', boxShadow: '0 0 6px var(--accent-green)' }} />
          <span style={{ fontSize: '10px', color: 'var(--accent-green)' }}>ENGINE ONLINE</span>
        </div>

        {/* Content */}
        <div className="content-area">
          {renderContent()}
        </div>
      </div>
    </div>
  );
}
