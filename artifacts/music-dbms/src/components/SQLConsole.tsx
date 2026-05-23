import React, { useState } from 'react';
import { Terminal, Play, RotateCcw } from 'lucide-react';
import type { DatabaseEngine } from '../lib/DatabaseEngine';

interface Props {
  dbInstance: DatabaseEngine;
}

const EXAMPLE_QUERIES = [
  { label: 'All Songs', sql: 'SELECT * FROM songs;' },
  { label: 'Trending Tracks View', sql: 'SELECT * FROM vw_trending_tracks;' },
  { label: 'All Playlists', sql: 'SELECT * FROM vw_playlist_directory;' },
  { label: 'All Users', sql: 'SELECT * FROM users;' },
  { label: 'Audit Log', sql: 'SELECT * FROM audit_log;' },
];

interface QueryResult {
  status: string;
  headers?: string[];
  rows?: Record<string, unknown>[];
  message?: string;
}

export default function SQLConsole({ dbInstance }: Props) {
  const [sql, setSql] = useState('SELECT * FROM vw_trending_tracks;');
  const [result, setResult] = useState<QueryResult | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  const runQuery = () => {
    if (!sql.trim()) return;
    setIsRunning(true);
    setTimeout(() => {
      const res = dbInstance.executeCustomSQL(sql);
      setResult(res as QueryResult);
      setIsRunning(false);
    }, 200);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.ctrlKey && e.key === 'Enter') {
      runQuery();
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.target as HTMLTextAreaElement;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const newVal = sql.slice(0, start) + '  ' + sql.slice(end);
      setSql(newVal);
      setTimeout(() => target.setSelectionRange(start + 2, start + 2), 0);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <Terminal size={18} style={{ color: 'var(--accent-cyan)' }} />
        <h2 style={{ fontSize: '16px', fontWeight: 700 }}>Interactive SQL Console</h2>
        <span className="badge badge-green" style={{ marginLeft: 'auto' }}>SANDBOX MODE</span>
      </div>

      {/* Quick queries */}
      <div className="glass-card">
        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '1px' }}>Quick Queries</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {EXAMPLE_QUERIES.map(q => (
            <button
              key={q.label}
              onClick={() => setSql(q.sql)}
              className="btn btn-secondary"
              style={{ fontSize: '11px', padding: '5px 10px' }}
            >
              {q.label}
            </button>
          ))}
        </div>
      </div>

      {/* Editor */}
      <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
          <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--accent-red)' }} />
          <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--accent-orange)' }} />
          <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--accent-green)' }} />
          <span style={{ fontSize: '11px', color: 'var(--text-muted)', marginLeft: '6px' }}>query.sql</span>
          <span style={{ fontSize: '10px', color: 'var(--text-muted)', marginLeft: 'auto' }}>Ctrl+Enter to run</span>
        </div>
        <textarea
          className="sql-textarea"
          value={sql}
          onChange={e => setSql(e.target.value)}
          onKeyDown={handleKeyDown}
          rows={5}
          spellCheck={false}
        />
        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            onClick={runQuery}
            className="btn btn-primary"
            disabled={isRunning}
            style={{ gap: '6px' }}
          >
            <Play size={13} fill="currentColor" />
            {isRunning ? 'Executing...' : 'Run Query'}
          </button>
          <button
            onClick={() => { setSql(''); setResult(null); }}
            className="btn btn-secondary"
          >
            <RotateCcw size={13} />
            Clear
          </button>
        </div>
      </div>

      {/* Results */}
      {result && (
        <div className="glass-card" style={{ gap: '12px', display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '13px', fontWeight: 600 }}>Result</span>
            <span className={`badge ${result.status === 'SUCCESS' ? 'badge-green' : 'badge-red'}`}>
              {result.status}
            </span>
            {result.rows && (
              <span style={{ fontSize: '11px', color: 'var(--text-muted)', marginLeft: 'auto' }}>
                {result.rows.length} row{result.rows.length !== 1 ? 's' : ''}
              </span>
            )}
          </div>

          {result.status === 'ERROR' && (
            <div style={{ background: 'rgba(255,64,64,0.08)', border: '1px solid rgba(255,64,64,0.2)', borderRadius: '8px', padding: '12px', fontSize: '12px', color: 'var(--accent-red)', fontFamily: 'JetBrains Mono, monospace' }}>
              {result.message}
            </div>
          )}

          {result.status === 'SUCCESS' && result.headers && result.rows && (
            <div style={{ overflowX: 'auto', borderRadius: '8px', border: 'var(--glass-border)' }}>
              <table className="data-table">
                <thead>
                  <tr>{result.headers.map(h => <th key={h}>{h}</th>)}</tr>
                </thead>
                <tbody>
                  {result.rows.slice(0, 50).map((row, i) => (
                    <tr key={i}>
                      {result.headers!.map(h => (
                        <td key={h}>
                          {row[h] === null || row[h] === undefined
                            ? <span style={{ color: 'var(--text-muted)' }}>NULL</span>
                            : String(row[h]).length > 60
                              ? String(row[h]).slice(0, 60) + '…'
                              : String(row[h])
                          }
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              {result.rows.length > 50 && (
                <div style={{ padding: '8px 12px', fontSize: '11px', color: 'var(--text-muted)', borderTop: 'var(--glass-border)' }}>
                  Showing first 50 of {result.rows.length} rows
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* SQL Reference */}
      <div className="glass-card">
        <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '12px' }}>
          Supported Tables & Views
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '8px' }}>
          {[
            { name: 'songs', type: 'BASE TABLE', color: 'var(--accent-cyan)' },
            { name: 'users', type: 'BASE TABLE', color: 'var(--accent-green)' },
            { name: 'artists', type: 'BASE TABLE', color: 'var(--accent-green)' },
            { name: 'albums', type: 'BASE TABLE', color: 'var(--accent-green)' },
            { name: 'playlists', type: 'BASE TABLE', color: 'var(--accent-purple)' },
            { name: 'playlist_songs', type: 'BASE TABLE', color: 'var(--accent-purple)' },
            { name: 'audit_log', type: 'BASE TABLE', color: 'var(--accent-orange)' },
            { name: 'vw_trending_tracks', type: 'VIEW', color: 'var(--accent-cyan)' },
            { name: 'vw_playlist_directory', type: 'VIEW', color: 'var(--accent-cyan)' },
          ].map(t => (
            <div key={t.name} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '6px 10px', background: 'rgba(0,0,0,0.2)', borderRadius: '6px' }}>
              <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: t.color, flexShrink: 0 }} />
              <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '11px', color: t.color }}>{t.name}</span>
              <span style={{ fontSize: '9px', color: 'var(--text-muted)', marginLeft: 'auto' }}>{t.type}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
