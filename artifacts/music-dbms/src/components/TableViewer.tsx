import React, { useState, useMemo } from 'react';
import { Search } from 'lucide-react';
import type { DatabaseEngine } from '../lib/DatabaseEngine';

interface Props {
  dbInstance: DatabaseEngine;
}

const TABLES = [
  { key: 'songs', label: '🎶 Songs (vw_trending_tracks)', color: 'var(--accent-cyan)' },
  { key: 'playlists', label: '📁 Playlists (vw_playlist_directory)', color: 'var(--accent-purple)' },
  { key: 'users', label: '👤 Users', color: 'var(--accent-green)' },
  { key: 'audit', label: '📜 Audit Log', color: 'var(--accent-orange)' },
];

export default function TableViewer({ dbInstance }: Props) {
  const [activeTable, setActiveTable] = useState('songs');
  // FIX: search state is at this component level — never re-mounted mid-type
  const [searchQuery, setSearchQuery] = useState('');

  const rawData = useMemo(() => {
    switch (activeTable) {
      case 'songs': return dbInstance.getSongs() as Record<string, unknown>[];
      case 'playlists': return dbInstance.getPlaylists() as Record<string, unknown>[];
      case 'users': return dbInstance.getUsers() as Record<string, unknown>[];
      case 'audit': return dbInstance.getAuditLogs() as Record<string, unknown>[];
      default: return [];
    }
  }, [activeTable, dbInstance]);

  // FIX: filter applied after stable state, not re-mounting the input
  const filteredData = useMemo(() => {
    if (!searchQuery.trim()) return rawData;
    const q = searchQuery.toLowerCase();
    return rawData.filter(row =>
      Object.values(row).some(val =>
        val !== null && val !== undefined && String(val).toLowerCase().includes(q)
      )
    );
  }, [rawData, searchQuery]);

  const columns = rawData.length > 0 ? Object.keys(rawData[0]) : [];

  const formatCell = (val: unknown) => {
    if (val === null || val === undefined) return <span style={{ color: 'var(--text-muted)' }}>NULL</span>;
    const s = String(val);
    if (s.length > 60) return s.slice(0, 60) + '…';
    return s;
  };

  const activeTableMeta = TABLES.find(t => t.key === activeTable);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Table tabs */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        {TABLES.map(t => (
          <button
            key={t.key}
            onClick={() => { setActiveTable(t.key); setSearchQuery(''); }}
            className={`tab-btn${activeTable === t.key ? ' active' : ''}`}
            style={activeTable === t.key ? { borderColor: t.color, color: t.color, background: `${t.color}15` } : {}}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Search + row count */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <div style={{ position: 'relative', flex: 1, maxWidth: '320px' }}>
          <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }} />
          {/* FIX: standard controlled input — value + onChange, no key shenanigans */}
          <input
            type="text"
            className="search-input"
            placeholder={`Search ${activeTableMeta?.label ?? ''}…`}
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            style={{ paddingLeft: '32px' }}
          />
        </div>
        <span style={{ fontSize: '11px', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
          {filteredData.length} / {rawData.length} rows
        </span>
        {searchQuery && (
          <button
            onClick={() => setSearchQuery('')}
            className="btn btn-secondary"
            style={{ padding: '4px 10px', fontSize: '11px' }}
          >
            Clear
          </button>
        )}
      </div>

      {/* Table */}
      <div style={{ overflowX: 'auto', borderRadius: '8px', border: 'var(--glass-border)' }}>
        <table className="data-table">
          <thead>
            <tr>
              {columns.map(col => (
                <th key={col}>{col}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filteredData.length === 0 ? (
              <tr>
                <td colSpan={columns.length} style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)' }}>
                  {searchQuery ? `No rows matching "${searchQuery}"` : 'No data'}
                </td>
              </tr>
            ) : (
              filteredData.map((row, i) => (
                <tr key={i}>
                  {columns.map(col => (
                    <td key={col}>{formatCell(row[col])}</td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
