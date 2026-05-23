import React from 'react';
import { Database, Eye, ShieldAlert, Cpu, Users } from 'lucide-react';
import TableViewer from './TableViewer';
import type { DatabaseEngine } from '../lib/DatabaseEngine';

interface Props {
  dbInstance: DatabaseEngine;
}

export default function DBMSDashboard({ dbInstance }: Props) {
  const stats = dbInstance.getStats();

  const formatSize = (bytes: number) => {
    if (!bytes) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>

      {/* STATS */}
      <div className="stats-grid">
        <div className="glass-card stat-card cyan">
          <div className="stat-lbl">Catalog Size</div>
          <div className="stat-val">{formatSize(stats.db_size_bytes)}</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px' }}>
            <Database size={11} />
            <span>Client-side RDBMS Simulator</span>
          </div>
        </div>

        <div className="glass-card stat-card purple">
          <div className="stat-lbl">Songs / Users</div>
          <div className="stat-val" style={{ fontSize: '22px', display: 'flex', gap: '10px', alignItems: 'center' }}>
            <span>🎵 {stats.songs}</span>
            <span style={{ fontSize: '16px', color: 'var(--text-muted)' }}>|</span>
            <span>👤 {stats.users}</span>
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '5px' }}>
            <Users size={11} />
            Relational Schema Entries
          </div>
        </div>

        <div className="glass-card stat-card green">
          <div className="stat-lbl">Active Views</div>
          <div className="stat-val">{stats.active_views}</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: 'var(--accent-green)', marginTop: '4px' }}>
            <Eye size={11} />
            <span>vw_playlist_directory, vw_trending_tracks</span>
          </div>
        </div>

        <div className="glass-card stat-card orange">
          <div className="stat-lbl">Active Triggers</div>
          <div className="stat-val">{stats.active_triggers}</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: 'var(--accent-orange)', marginTop: '4px' }}>
            <ShieldAlert size={11} />
            <span>Song inserts & purges tracked</span>
          </div>
        </div>
      </div>

      {/* TABLE VIEWER */}
      <div className="glass-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
          <Cpu size={18} style={{ color: 'var(--accent-cyan)' }} />
          <h2 style={{ fontSize: '16px', fontWeight: 700 }}>Interactive Database Tables</h2>
          <span className="badge badge-cyan" style={{ marginLeft: 'auto' }}>LIVE DATA</span>
        </div>
        <TableViewer dbInstance={dbInstance} />
      </div>

      {/* ER DIAGRAM */}
      <div className="glass-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
          <Database size={18} style={{ color: 'var(--accent-cyan)' }} />
          <h2 style={{ fontSize: '16px', fontWeight: 700 }}>Entity-Relationship (ER) Diagram</h2>
        </div>
        <div style={{ width: '100%', overflowX: 'auto', backgroundColor: '#04050b', border: 'var(--glass-border)', borderRadius: '12px', padding: '20px' }}>
          <svg width="900" height="420" viewBox="0 0 900 420" style={{ display: 'block', margin: '0 auto' }}>
            <defs>
              <filter id="glow">
                <feGaussianBlur stdDeviation="3" result="blur" />
                <feComposite in="SourceGraphic" in2="blur" operator="over" />
              </filter>
              <linearGradient id="grad-line-1" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#00f0ff" stopOpacity="0.8" />
                <stop offset="100%" stopColor="#7000ff" stopOpacity="0.4" />
              </linearGradient>
            </defs>

            {/* Connections */}
            <path d="M 180,80 L 320,80" fill="none" stroke="url(#grad-line-1)" strokeWidth="2" strokeDasharray="4 2" />
            <text x="190" y="75" fill="#00f0ff" fontSize="10" fontWeight="bold">1</text>
            <text x="305" y="75" fill="#00f0ff" fontSize="10" fontWeight="bold">∞</text>
            <path d="M 180,240 L 320,240" fill="none" stroke="url(#grad-line-1)" strokeWidth="2" />
            <text x="190" y="235" fill="#00f0ff" fontSize="10" fontWeight="bold">1</text>
            <text x="305" y="235" fill="#00f0ff" fontSize="10" fontWeight="bold">∞</text>
            <path d="M 480,240 L 520,240" fill="none" stroke="url(#grad-line-1)" strokeWidth="2" />
            <text x="490" y="235" fill="#00f0ff" fontSize="10" fontWeight="bold">1</text>
            <text x="508" y="235" fill="#00f0ff" fontSize="10" fontWeight="bold">∞</text>
            <path d="M 480,80 L 520,80" fill="none" stroke="url(#grad-line-1)" strokeWidth="2" />
            <text x="490" y="75" fill="#00f0ff" fontSize="10" fontWeight="bold">1</text>
            <text x="508" y="75" fill="#00f0ff" fontSize="10" fontWeight="bold">∞</text>
            <path d="M 600,180 L 600,120" fill="none" stroke="url(#grad-line-1)" strokeWidth="2" />
            <text x="605" y="170" fill="#00f0ff" fontSize="10" fontWeight="bold">1</text>
            <text x="605" y="132" fill="#00f0ff" fontSize="10" fontWeight="bold">∞</text>

            {/* Users */}
            <g transform="translate(20,20)">
              <rect x="0" y="0" width="160" height="120" rx="8" fill="#0d0e15" stroke="#00f0ff" strokeWidth="1" />
              <rect x="0" y="0" width="160" height="30" rx="8" fill="rgba(0,240,255,0.1)" />
              <text x="12" y="20" fill="#e8eaf6" fontSize="12" fontWeight="bold">👤 Users</text>
              <text x="12" y="52" fill="#00f0ff" fontSize="10" fontWeight="bold">🔑 id [PK]</text>
              <text x="12" y="72" fill="#e8eaf6" fontSize="10">username (string)</text>
              <text x="12" y="92" fill="#e8eaf6" fontSize="10">email (string)</text>
              <text x="12" y="110" fill="#8b91b8" fontSize="9">status (Active|Deact)</text>
            </g>

            {/* Playlists */}
            <g transform="translate(320,20)">
              <rect x="0" y="0" width="160" height="120" rx="8" fill="#0d0e15" stroke="#00f0ff" strokeWidth="1" />
              <rect x="0" y="0" width="160" height="30" rx="8" fill="rgba(0,240,255,0.1)" />
              <text x="12" y="20" fill="#e8eaf6" fontSize="12" fontWeight="bold">📁 Playlists</text>
              <text x="12" y="52" fill="#00f0ff" fontSize="10" fontWeight="bold">🔑 id [PK]</text>
              <text x="12" y="72" fill="#8b91b8" fontSize="10">🔗 user_id [FK]</text>
              <text x="12" y="92" fill="#e8eaf6" fontSize="10">name (string)</text>
              <text x="12" y="110" fill="#00ff88" fontSize="9">song_count [Trigger]</text>
            </g>

            {/* Playlist_Songs */}
            <g transform="translate(520,20)">
              <rect x="0" y="0" width="160" height="100" rx="8" fill="#0d0e15" stroke="#7000ff" strokeWidth="1" filter="url(#glow)" />
              <rect x="0" y="0" width="160" height="30" rx="8" fill="rgba(112,0,255,0.2)" />
              <text x="12" y="20" fill="#e8eaf6" fontSize="11" fontWeight="bold">🔗 Playlist_Songs</text>
              <text x="12" y="52" fill="#7000ff" fontSize="10" fontWeight="bold">🔑🔗 playlist_id [PK,FK]</text>
              <text x="12" y="72" fill="#7000ff" fontSize="10" fontWeight="bold">🔑🔗 song_id [PK,FK]</text>
              <text x="12" y="92" fill="#8b91b8" fontSize="9">added_at (datetime)</text>
            </g>

            {/* Artists */}
            <g transform="translate(20,180)">
              <rect x="0" y="0" width="160" height="110" rx="8" fill="#0d0e15" stroke="#00f0ff" strokeWidth="1" />
              <rect x="0" y="0" width="160" height="30" rx="8" fill="rgba(0,240,255,0.1)" />
              <text x="12" y="20" fill="#e8eaf6" fontSize="12" fontWeight="bold">🎤 Artists</text>
              <text x="12" y="52" fill="#00f0ff" fontSize="10" fontWeight="bold">🔑 id [PK]</text>
              <text x="12" y="72" fill="#e8eaf6" fontSize="10">name (string)</text>
              <text x="12" y="92" fill="#e8eaf6" fontSize="10">genre (string)</text>
            </g>

            {/* Albums */}
            <g transform="translate(320,180)">
              <rect x="0" y="0" width="160" height="110" rx="8" fill="#0d0e15" stroke="#00f0ff" strokeWidth="1" />
              <rect x="0" y="0" width="160" height="30" rx="8" fill="rgba(0,240,255,0.1)" />
              <text x="12" y="20" fill="#e8eaf6" fontSize="12" fontWeight="bold">💿 Albums</text>
              <text x="12" y="52" fill="#00f0ff" fontSize="10" fontWeight="bold">🔑 id [PK]</text>
              <text x="12" y="72" fill="#8b91b8" fontSize="10">🔗 artist_id [FK]</text>
              <text x="12" y="92" fill="#e8eaf6" fontSize="10">title (string)</text>
            </g>

            {/* Songs */}
            <g transform="translate(520,180)">
              <rect x="0" y="0" width="160" height="120" rx="8" fill="#0d0e15" stroke="#00f0ff" strokeWidth="1" />
              <rect x="0" y="0" width="160" height="30" rx="8" fill="rgba(0,240,255,0.1)" />
              <text x="12" y="20" fill="#e8eaf6" fontSize="12" fontWeight="bold">🎶 Songs</text>
              <text x="12" y="52" fill="#00f0ff" fontSize="10" fontWeight="bold">🔑 id [PK]</text>
              <text x="12" y="72" fill="#8b91b8" fontSize="10">🔗 album_id [FK]</text>
              <text x="12" y="92" fill="#e8eaf6" fontSize="10">title (string)</text>
              <text x="12" y="110" fill="#8b91b8" fontSize="9">play_count (int)</text>
            </g>

            {/* Audit Log */}
            <g transform="translate(710,20)">
              <rect x="0" y="0" width="170" height="130" rx="8" fill="#0d0e15" stroke="#ffb800" strokeWidth="1" />
              <rect x="0" y="0" width="170" height="30" rx="8" fill="rgba(255,184,0,0.1)" />
              <text x="12" y="20" fill="#e8eaf6" fontSize="12" fontWeight="bold">📜 Audit_Log</text>
              <text x="12" y="52" fill="#ffb800" fontSize="10" fontWeight="bold">🔑 id [PK]</text>
              <text x="12" y="72" fill="#e8eaf6" fontSize="10">action_type (string)</text>
              <text x="12" y="92" fill="#e8eaf6" fontSize="10">details (text)</text>
              <text x="12" y="112" fill="#8b91b8" fontSize="9">timestamp (datetime)</text>
            </g>

            {/* Legend */}
            <g transform="translate(710,220)">
              <rect x="0" y="0" width="170" height="80" rx="6" fill="#07070c" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
              <text x="10" y="20" fill="#8b91b8" fontSize="10" fontWeight="bold">DIAGRAM LEGEND</text>
              <rect x="10" y="32" width="10" height="10" fill="#00f0ff" rx="2" />
              <text x="28" y="41" fill="#e8eaf6" fontSize="9">Standard Relations</text>
              <rect x="10" y="52" width="10" height="10" fill="#7000ff" rx="2" />
              <text x="28" y="61" fill="#e8eaf6" fontSize="9">Composite PK-FK Mapping</text>
            </g>
          </svg>
        </div>
      </div>
    </div>
  );
}
