import React, { useState } from 'react';
import { Zap, GitMerge, UserX, CheckCircle, XCircle, RotateCcw } from 'lucide-react';
import type { DatabaseEngine } from '../lib/DatabaseEngine';

interface Props {
  dbInstance: DatabaseEngine;
}

interface OpResult {
  status: string;
  message: string;
}

export default function ProceduresTransactions({ dbInstance }: Props) {
  const [addSongPid, setAddSongPid] = useState('1');
  const [addSongSid, setAddSongSid] = useState('1');
  const [mergeSource, setMergeSource] = useState('1');
  const [mergeDest, setMergeDest] = useState('2');
  const [deactivateUid, setDeactivateUid] = useState('3');
  const [forceRollback, setForceRollback] = useState(false);

  const [results, setResults] = useState<Record<string, OpResult | null>>({
    addSong: null,
    merge: null,
    deactivate: null,
  });

  const exec = (key: string, fn: () => OpResult) => {
    const res = fn();
    setResults(prev => ({ ...prev, [key]: res }));
  };

  const ResultBox = ({ result }: { result: OpResult | null }) => {
    if (!result) return null;
    const isOk = result.status === 'SUCCESS' || result.status === 'COMMIT';
    const isRollback = result.status === 'ROLLBACK_SUCCESSFUL';
    const color = isOk ? 'var(--accent-green)' : isRollback ? 'var(--accent-orange)' : 'var(--accent-red)';
    const bg = isOk ? 'rgba(0,255,136,0.06)' : isRollback ? 'rgba(255,184,0,0.06)' : 'rgba(255,64,64,0.06)';
    return (
      <div style={{ background: bg, border: `1px solid ${color}30`, borderRadius: '8px', padding: '12px', marginTop: '10px', display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
        {isOk ? <CheckCircle size={16} style={{ color, flexShrink: 0, marginTop: '2px' }} /> : <XCircle size={16} style={{ color, flexShrink: 0, marginTop: '2px' }} />}
        <div>
          <div style={{ fontSize: '11px', fontWeight: 700, color, textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '4px' }}>{result.status}</div>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)', fontFamily: 'JetBrains Mono, monospace', lineHeight: 1.5 }}>{result.message}</div>
        </div>
      </div>
    );
  };

  const playlists = dbInstance.getPlaylists();
  const songs = dbInstance.getSongs();
  const users = dbInstance.getUsers();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <Zap size={18} style={{ color: 'var(--accent-cyan)' }} />
        <h2 style={{ fontSize: '16px', fontWeight: 700 }}>Stored Procedures & Transactions</h2>
        <span className="badge badge-orange" style={{ marginLeft: 'auto' }}>ACID COMPLIANT</span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '16px' }}>
        {/* sp_add_song_safely */}
        <div className="procedure-card">
          <div className="procedure-card-header">
            <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'rgba(0,240,255,0.1)', border: '1px solid rgba(0,240,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Zap size={15} style={{ color: 'var(--accent-cyan)' }} />
            </div>
            <div>
              <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '13px', color: 'var(--accent-cyan)', fontWeight: 700 }}>sp_add_song_safely</div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Stored Procedure — Constraint Checked INSERT</div>
            </div>
          </div>

          <div className="code-block" style={{ fontSize: '10px' }}>
            <span className="code-comment">-- Validates: playlist exists, song exists,</span>{'\n'}
            <span className="code-comment">-- no duplicates, song limit ≤ 20</span>{'\n'}
            <span className="code-keyword">CALL</span> sp_add_song_safely(playlist_id, song_id);
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ display: 'flex', gap: '8px' }}>
              <div style={{ flex: 1 }}>
                <label style={{ fontSize: '10px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Playlist</label>
                <select
                  value={addSongPid}
                  onChange={e => setAddSongPid(e.target.value)}
                  className="search-input"
                  style={{ fontSize: '12px', padding: '6px 10px' }}
                >
                  {playlists.map(p => (
                    <option key={p.playlist_id} value={p.playlist_id} style={{ background: '#0c0d16' }}>
                      {p.playlist_name}
                    </option>
                  ))}
                </select>
              </div>
              <div style={{ flex: 1 }}>
                <label style={{ fontSize: '10px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Song</label>
                <select
                  value={addSongSid}
                  onChange={e => setAddSongSid(e.target.value)}
                  className="search-input"
                  style={{ fontSize: '12px', padding: '6px 10px' }}
                >
                  {songs.map(s => (
                    <option key={s.song_id} value={s.song_id} style={{ background: '#0c0d16' }}>
                      {s.song_title}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <button
              onClick={() => exec('addSong', () => dbInstance.addSongSafely(Number(addSongPid), Number(addSongSid)))}
              className="btn btn-primary"
              style={{ width: '100%' }}
            >
              <Zap size={13} /> Execute Procedure
            </button>
          </div>
          <ResultBox result={results.addSong} />
        </div>

        {/* sp_merge_playlists */}
        <div className="procedure-card">
          <div className="procedure-card-header">
            <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'rgba(112,0,255,0.1)', border: '1px solid rgba(112,0,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <GitMerge size={15} style={{ color: 'var(--accent-purple)' }} />
            </div>
            <div>
              <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '13px', color: 'var(--accent-purple)', fontWeight: 700 }}>sp_merge_playlists</div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Stored Procedure — Atomic Playlist Merge</div>
            </div>
          </div>

          <div className="code-block" style={{ fontSize: '10px' }}>
            <span className="code-comment">-- Copies all songs from source to dest.</span>{'\n'}
            <span className="code-comment">-- Skips duplicates, respects limits.</span>{'\n'}
            <span className="code-keyword">CALL</span> sp_merge_playlists(source_id, dest_id);
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ display: 'flex', gap: '8px' }}>
              <div style={{ flex: 1 }}>
                <label style={{ fontSize: '10px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Source Playlist</label>
                <select
                  value={mergeSource}
                  onChange={e => setMergeSource(e.target.value)}
                  className="search-input"
                  style={{ fontSize: '12px', padding: '6px 10px' }}
                >
                  {playlists.map(p => (
                    <option key={p.playlist_id} value={p.playlist_id} style={{ background: '#0c0d16' }}>{p.playlist_name}</option>
                  ))}
                </select>
              </div>
              <div style={{ flex: 1 }}>
                <label style={{ fontSize: '10px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Destination</label>
                <select
                  value={mergeDest}
                  onChange={e => setMergeDest(e.target.value)}
                  className="search-input"
                  style={{ fontSize: '12px', padding: '6px 10px' }}
                >
                  {playlists.map(p => (
                    <option key={p.playlist_id} value={p.playlist_id} style={{ background: '#0c0d16' }}>{p.playlist_name}</option>
                  ))}
                </select>
              </div>
            </div>
            <button
              onClick={() => exec('merge', () => dbInstance.mergePlaylists(Number(mergeSource), Number(mergeDest)))}
              className="btn"
              style={{ background: 'rgba(112,0,255,0.15)', color: 'var(--accent-purple)', border: '1px solid rgba(112,0,255,0.2)', width: '100%' }}
            >
              <GitMerge size={13} /> Merge Playlists
            </button>
          </div>
          <ResultBox result={results.merge} />
        </div>

        {/* deactivateUser transaction */}
        <div className="procedure-card">
          <div className="procedure-card-header">
            <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'rgba(255,64,64,0.1)', border: '1px solid rgba(255,64,64,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <UserX size={15} style={{ color: 'var(--accent-red)' }} />
            </div>
            <div>
              <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '13px', color: 'var(--accent-red)', fontWeight: 700 }}>tx_deactivate_user</div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>ACID Transaction — Cascade Delete</div>
            </div>
          </div>

          <div className="code-block" style={{ fontSize: '10px' }}>
            <span className="code-keyword">BEGIN TRANSACTION</span>;{'\n'}
            <span className="code-comment">  -- 1. UPDATE users SET status = 'Deactivated'</span>{'\n'}
            <span className="code-comment">  -- 2. CASCADE DELETE owned playlists</span>{'\n'}
            <span className="code-comment">  -- 3. Audit log INSERT</span>{'\n'}
            <span className="code-keyword">COMMIT</span>; <span className="code-comment">-- or ROLLBACK on failure</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div>
              <label style={{ fontSize: '10px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Target User</label>
              <select
                value={deactivateUid}
                onChange={e => setDeactivateUid(e.target.value)}
                className="search-input"
                style={{ fontSize: '12px', padding: '6px 10px' }}
              >
                {users.map(u => (
                  <option key={u.id} value={u.id} style={{ background: '#0c0d16' }}>
                    {u.username} ({u.status})
                  </option>
                ))}
              </select>
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '12px', color: 'var(--text-secondary)' }}>
              <input
                type="checkbox"
                checked={forceRollback}
                onChange={e => setForceRollback(e.target.checked)}
                style={{ width: '14px', height: '14px', accentColor: 'var(--accent-orange)' }}
              />
              Force constraint failure (demo ROLLBACK)
            </label>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                onClick={() => exec('deactivate', () => dbInstance.deactivateUser(Number(deactivateUid), forceRollback))}
                className="btn btn-danger"
                style={{ flex: 1 }}
              >
                <UserX size={13} /> Run Transaction
              </button>
              <button
                onClick={() => { dbInstance.reset(); setResults({ addSong: null, merge: null, deactivate: null }); }}
                className="btn btn-secondary"
                title="Reset database"
              >
                <RotateCcw size={13} />
              </button>
            </div>
          </div>
          <ResultBox result={results.deactivate} />
        </div>
      </div>

      {/* Trigger Info */}
      <div className="glass-card">
        <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '14px' }}>Active Database Triggers</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          {[
            {
              name: 'fn_playlist_song_added',
              event: 'AFTER INSERT ON playlist_songs',
              action: 'Increments playlist.song_count and total_duration_seconds. Inserts AUDIT_LOG entry.',
              color: 'var(--accent-green)'
            },
            {
              name: 'fn_playlist_song_removed',
              event: 'AFTER DELETE ON playlist_songs',
              action: 'Decrements playlist.song_count and total_duration_seconds. Inserts AUDIT_LOG entry.',
              color: 'var(--accent-orange)'
            }
          ].map(t => (
            <div key={t.name} style={{ background: 'rgba(0,0,0,0.25)', borderRadius: '8px', padding: '12px', borderLeft: `3px solid ${t.color}` }}>
              <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '12px', color: t.color, fontWeight: 700, marginBottom: '6px' }}>{t.name}</div>
              <div style={{ fontSize: '10px', color: 'var(--accent-cyan)', marginBottom: '4px', fontFamily: 'JetBrains Mono, monospace' }}>{t.event}</div>
              <div style={{ fontSize: '11px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>{t.action}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
