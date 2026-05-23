import React, { useState } from 'react';
import type { DatabaseEngine } from '../lib/DatabaseEngine';

interface Props {
  db: DatabaseEngine;
}

const SQL_TPLS = [
  { l: 'Trending Tracks', s: 'SELECT * FROM vw_trending_tracks;' },
  { l: 'Playlist Directory', s: 'SELECT * FROM vw_playlist_directory;' },
  { l: 'All Users', s: 'SELECT * FROM users;' },
  { l: 'Audit Log', s: 'SELECT * FROM audit_log;' },
  { l: 'Playlist Songs', s: 'SELECT * FROM playlist_songs;' },
];

const TABLES = ['songs', 'playlists', 'users', 'audit_log', 'playlist_songs'] as const;
type TableKey = typeof TABLES[number];

interface QueryResult {
  status: string;
  headers?: string[];
  rows?: Record<string, unknown>[];
  message?: string;
}

export default function SQLPage({ db }: Props) {
  const [sql, setSql] = useState('SELECT * FROM vw_trending_tracks;');
  const [result, setResult] = useState<QueryResult | null>(null);
  const [activeTbl, setActiveTbl] = useState<TableKey>('songs');
  const stats = db.getStats();

  let tblData: Record<string, unknown>[] = [];
  if (activeTbl === 'songs') tblData = db.getSongs() as Record<string, unknown>[];
  else if (activeTbl === 'playlists') tblData = db.getPlaylists() as Record<string, unknown>[];
  else if (activeTbl === 'users') tblData = db.getUsers() as Record<string, unknown>[];
  else if (activeTbl === 'audit_log') tblData = db.getAuditLogs() as Record<string, unknown>[];
  else if (activeTbl === 'playlist_songs') tblData = db.playlist_songs as Record<string, unknown>[];
  const hdrs = tblData.length ? Object.keys(tblData[0]) : [];

  const runSQL = () => {
    const res = db.executeCustomSQL(sql);
    setResult(res as QueryResult);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') runSQL();
    if (e.key === 'Tab') {
      e.preventDefault();
      const t = e.target as HTMLTextAreaElement;
      const start = t.selectionStart;
      const end = t.selectionEnd;
      const nv = sql.slice(0, start) + '  ' + sql.slice(end);
      setSql(nv);
      setTimeout(() => t.setSelectionRange(start + 2, start + 2), 0);
    }
  };

  return (
    <div className="page">
      <div className="stats-g">
        <div className="stat-c c"><div className="sl">Catalog Songs</div><div className="sv">{stats.songs}</div><div className="ss">indexed tracks</div></div>
        <div className="stat-c"><div className="sl">Active Views</div><div className="sv">{stats.active_views}</div><div className="ss">SQL-queryable</div></div>
        <div className="stat-c g"><div className="sl">Triggers</div><div className="sv">{stats.active_triggers}</div><div className="ss">auto-fire on change</div></div>
        <div className="stat-c o"><div className="sl">Audit Logs</div><div className="sv">{stats.audit_logs}</div><div className="ss">events recorded</div></div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '18px', marginTop: '18px' }}>
        <div>
          <div className="sec-title mb12">💻 SQL Query Terminal</div>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '11px' }}>
            {SQL_TPLS.map((t, i) => (
              <button key={i} className="btn-gl" onClick={() => setSql(t.s)}>📋 {t.l}</button>
            ))}
          </div>
          <div className="term-box">
            <div className="term-hdr">
              <div className="td r"/><div className="td y"/><div className="td g"/>
              <span className="term-lbl">QUERY_EDITOR.SQL</span>
            </div>
            <textarea
              className="sql-ed"
              value={sql}
              onChange={e => setSql(e.target.value)}
              onKeyDown={handleKeyDown}
              spellCheck={false}
            />
            <div className="term-ftr">
              <button className="run-btn" onClick={runSQL}>▶ Execute</button>
            </div>
          </div>

          {result && result.status === 'ERROR' && (
            <div className="sql-err">⚠️ {result.message}</div>
          )}
          {result && result.status === 'SUCCESS' && result.rows && (
            <>
              <div className="sql-ok">✓ {result.rows.length} rows returned</div>
              <div className="tbl-wrap">
                <table className="dbt">
                  <thead><tr>{result.headers?.map(h => <th key={h}>{h}</th>)}</tr></thead>
                  <tbody>
                    {result.rows.slice(0, 40).map((row, i) => (
                      <tr key={i}>
                        {result.headers?.map(h => (
                          <td key={h}>{String(row[h] ?? 'NULL')}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        <div>
          <div className="sec-title mb12">📋 Table Browser</div>
          <div className="sql-tabs">
            {TABLES.map(t => (
              <button key={t} className={`sql-tab${activeTbl === t ? ' on' : ''}`} onClick={() => setActiveTbl(t)}>{t}</button>
            ))}
          </div>
          <div className="tbl-wrap">
            {tblData.length > 0 ? (
              <table className="dbt">
                <thead><tr>{hdrs.map(h => <th key={h}>{h}</th>)}</tr></thead>
                <tbody>
                  {tblData.map((row, i) => (
                    <tr key={i}>
                      {hdrs.map(h => <td key={h}>{String(row[h] ?? 'NULL')}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div style={{ padding: '40px', textAlign: 'center', color: 'var(--t3)' }}>No data</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
