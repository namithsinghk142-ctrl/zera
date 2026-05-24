import React from 'react';
import { Music, Database, Terminal, Zap, FileCode, RotateCcw } from 'lucide-react';
import type { DatabaseEngine } from '../lib/DatabaseEngine';

export type TabId = 'player' | 'dashboard' | 'console' | 'procedures' | 'assignment';

interface NavItem {
  id: TabId;
  label: string;
  icon: React.ReactNode;
  section?: string;
}

const NAV: NavItem[] = [
  { id: 'player', label: 'Music Player', icon: <Music size={15} />, section: 'APP' },
  { id: 'dashboard', label: 'DBMS Dashboard', icon: <Database size={15} />, section: 'DATABASE' },
  { id: 'console', label: 'SQL Console', icon: <Terminal size={15} /> },
  { id: 'procedures', label: 'Procedures & TX', icon: <Zap size={15} /> },
  { id: 'assignment', label: 'SQL Assignment', icon: <FileCode size={15} />, section: 'REFERENCE' },
];

interface Props {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  dbInstance: DatabaseEngine;
}

export default function Sidebar({ activeTab, onTabChange, dbInstance }: Props) {
  const stats = dbInstance.getStats();

  let lastSection = '';

  return (
    <div className="sidebar">
      {/* Logo */}
      <div className="sidebar-logo">
        <div className="sidebar-logo-title">SonicBase</div>
        <div className="sidebar-logo-sub">Music DBMS v1.0</div>
      </div>

      {/* Nav */}
      <nav className="sidebar-nav">
        {NAV.map(item => {
          const showSection = item.section && item.section !== lastSection;
          if (item.section) lastSection = item.section;
          return (
            <React.Fragment key={item.id}>
              {showSection && (
                <div className="nav-section-label">{item.section}</div>
              )}
              <button
                onClick={() => onTabChange(item.id)}
                className={`nav-item${activeTab === item.id ? ' active' : ''}`}
              >
                <span className="nav-icon">{item.icon}</span>
                {item.label}
              </button>
            </React.Fragment>
          );
        })}
      </nav>

      {/* Stats mini panel */}
      <div style={{ padding: '12px', borderTop: 'var(--glass-border)', borderBottom: 'var(--glass-border)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
        <div style={{ fontSize: '9px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1.5px', marginBottom: '4px' }}>Live Stats</div>
        {[
          { label: 'Songs', value: stats.songs, color: 'var(--accent-cyan)' },
          { label: 'Users', value: stats.users, color: 'var(--accent-green)' },
          { label: 'Playlists', value: stats.playlists, color: 'var(--accent-purple)' },
          { label: 'Audit Logs', value: stats.audit_logs, color: 'var(--accent-orange)' },
        ].map(s => (
          <div key={s.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{s.label}</span>
            <span style={{ fontSize: '12px', fontWeight: 700, color: s.color, fontFamily: 'Orbitron, monospace' }}>{s.value}</span>
          </div>
        ))}
      </div>

      {/* Footer */}
      <div className="sidebar-footer">
        <button
          onClick={() => dbInstance.reset()}
          className="btn btn-secondary"
          style={{ width: '100%', fontSize: '11px', padding: '7px', gap: '6px' }}
        >
          <RotateCcw size={12} />
          Reset Database
        </button>
        <div style={{ marginTop: '10px', lineHeight: 1.6 }}>
          <div style={{ color: 'var(--accent-cyan)', fontWeight: 600 }}>CLIENT-SIDE RDBMS</div>
          <div>Oracle SQL dialect</div>
          <div>ACID-compliant simulation</div>
        </div>
      </div>
    </div>
  );
}
