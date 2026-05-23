import React, { useState } from 'react';
import type { DatabaseEngine } from '../lib/DatabaseEngine';

interface Props {
  db: DatabaseEngine;
}

interface LabState {
  lab: string | null;
  step: number;
  st: 'ok' | 'fail' | null;
  msg: string;
}

const delay = (ms: number) => new Promise(r => setTimeout(r, ms));

const STEPS = [
  { t: 'BEGIN TRANSACTION;', s: 'Journal created. Locks acquired on rows.' },
  { t: 'VALIDATE CONSTRAINTS', s: 'Check uniqueness (PK), capacity (CHECK ≤20), existence.' },
  { t: 'EXECUTE MODIFICATIONS + TRIGGERS', s: 'Rows inserted/updated. Triggers fire automatically.' },
];

export default function LabPage({ db }: Props) {
  const [labState, setLabState] = useState<LabState>({ lab: null, step: 0, st: null, msg: '' });
  const [addPid, setAddPid] = useState('1');
  const [addSid, setAddSid] = useState('8');
  const [mergeS, setMergeS] = useState('1');
  const [mergeD, setMergeD] = useState('2');
  const [decUid, setDecUid] = useState('3');
  const [forceF, setForceF] = useState(false);

  const stats = db.getStats();
  const playlists = db.getPlaylists();
  const songs = db.getSongs();
  const users = db.getUsers();

  const runAdd = async () => {
    setLabState({ lab: 'add', step: 1, st: null, msg: '' });
    await delay(450); setLabState(s => ({ ...s, step: 2 }));
    await delay(550); setLabState(s => ({ ...s, step: 3 }));
    await delay(450);
    const r = db.addSongSafely(Number(addPid), Number(addSid));
    setLabState({ lab: 'add', step: 4, st: r.status === 'SUCCESS' ? 'ok' : 'fail', msg: r.message });
  };

  const runMerge = async () => {
    if (mergeS === mergeD) { alert('Source and target must be different!'); return; }
    setLabState({ lab: 'merge', step: 1, st: null, msg: '' });
    await delay(450); setLabState(s => ({ ...s, step: 2 }));
    await delay(650); setLabState(s => ({ ...s, step: 3 }));
    await delay(500);
    const r = db.mergePlaylists(Number(mergeS), Number(mergeD));
    setLabState({ lab: 'merge', step: 4, st: r.status === 'SUCCESS' ? 'ok' : 'fail', msg: r.message });
  };

  const runDec = async () => {
    setLabState({ lab: 'dec', step: 1, st: null, msg: '' });
    await delay(450); setLabState(s => ({ ...s, step: 2 }));
    await delay(600); setLabState(s => ({ ...s, step: 3 }));
    await delay(500);
    const r = db.deactivateUser(Number(decUid), forceF);
    setLabState({ lab: 'dec', step: 4, st: r.status === 'SUCCESS' ? 'ok' : 'fail', msg: r.message });
  };

  const L = labState;

  return (
    <div className="page">
      <div className="sec-title mb20">🧪 ACID Transaction Laboratory</div>

      <div className="stats-g">
        <div className="stat-c c"><div className="sl">Active Views</div><div className="sv">2</div><div className="ss">trending + directory</div></div>
        <div className="stat-c"><div className="sl">Triggers</div><div className="sv">2</div><div className="ss">insert + delete auto</div></div>
        <div className="stat-c g"><div className="sl">Procedures</div><div className="sv">2</div><div className="ss">add + merge</div></div>
        <div className="stat-c o"><div className="sl">Audit Entries</div><div className="sv">{stats.audit_logs}</div><div className="ss">total logged events</div></div>
      </div>

      <div className="lab-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {/* PROC 1 */}
          <div className={`proc-card${L.lab === 'add' ? ' running' : ''}`}>
            <div className="proc-ttl">PROCEDURE 1 — sp_add_song_safely</div>
            <div className="proc-desc">Validates uniqueness (composite PK), playlist capacity (≤20 via CHECK), then inserts atomically. Fires trg_after_song_insert on success.</div>
            <select className="proc-sel" value={addPid} onChange={e => setAddPid(e.target.value)}>
              {playlists.map(p => <option key={p.playlist_id} value={p.playlist_id}>📁 {p.playlist_name}</option>)}
            </select>
            <select className="proc-sel" value={addSid} onChange={e => setAddSid(e.target.value)}>
              {songs.map(s => <option key={s.song_id} value={s.song_id}>🎵 {s.song_title}</option>)}
            </select>
            <button className="exec-btn" onClick={runAdd}>▶ Execute Procedure</button>
          </div>

          {/* PROC 2 */}
          <div className={`proc-card${L.lab === 'merge' ? ' running' : ''}`}>
            <div className="proc-ttl">PROCEDURE 2 — sp_merge_playlists</div>
            <div className="proc-desc">Atomically copies unique songs from source to target. Skips duplicates. Each addition fires the insert trigger.</div>
            <select className="proc-sel" value={mergeS} onChange={e => setMergeS(e.target.value)}>
              {playlists.map(p => <option key={p.playlist_id} value={p.playlist_id}>Source: {p.playlist_name}</option>)}
            </select>
            <select className="proc-sel" value={mergeD} onChange={e => setMergeD(e.target.value)}>
              {playlists.map(p => <option key={p.playlist_id} value={p.playlist_id}>Target: {p.playlist_name}</option>)}
            </select>
            <button className="exec-btn" onClick={runMerge}>▶ Execute Procedure</button>
          </div>

          {/* TX DEACTIVATE */}
          <div className={`proc-card${L.lab === 'dec' ? ' running' : ''}`}>
            <div className="proc-ttl" style={{ color: 'var(--orange)' }}>TRANSACTION — tx_cascade_deactivation</div>
            <div className="proc-desc">Deactivates user &amp; purges playlists atomically. Check "Force Failure" to trigger a CHECK CONSTRAINT violation and watch ROLLBACK!</div>
            <select className="proc-sel" value={decUid} onChange={e => setDecUid(e.target.value)}>
              {users.map(u => <option key={u.id} value={u.id}>{u.username} ({u.status})</option>)}
            </select>
            <label className="proc-chk">
              <input type="checkbox" checked={forceF} onChange={e => setForceF(e.target.checked)} />
              ⚠️ Force Failure (triggers ROLLBACK)
            </label>
            <button className="exec-btn orange" onClick={runDec}>▶ Execute Transaction</button>
          </div>
        </div>

        {/* STEP VISUALIZER */}
        <div className="gc">
          <div className="sec-title" style={{ marginBottom: '18px' }}>⚡ ACID Atomicity Visualizer</div>
          {L.lab ? (
            <>
              <div className="step-flow">
                {STEPS.map((s, i) => {
                  const active = L.step > i;
                  const done = L.step > i + 1 && L.st !== 'fail';
                  const fail = L.step === i + 1 && L.st === 'fail';
                  return (
                    <div key={i} className={`flow-step${active ? ' on' : ''}${done ? ' done' : ''}${fail ? ' fail' : ''}`}>
                      <div className="step-dot">
                        {done ? '✓' : fail ? '✗' : i + 1}
                      </div>
                      <div>
                        <div className="step-ttl">{s.t}</div>
                        <div className="step-sub">{s.s}</div>
                      </div>
                    </div>
                  );
                })}
                {L.step >= 4 && L.st === 'ok' && (
                  <div className="flow-step on done">
                    <div className="step-dot">✓</div>
                    <div>
                      <div className="step-ttl" style={{ color: 'var(--green)' }}>COMMIT;</div>
                      <div className="step-sub">All changes persisted. Locks released.</div>
                    </div>
                  </div>
                )}
                {L.step >= 4 && L.st === 'fail' && (
                  <div className="flow-step on fail">
                    <div className="step-dot">✗</div>
                    <div>
                      <div className="step-ttl" style={{ color: 'var(--red)' }}>ROLLBACK;</div>
                      <div className="step-sub">Exception caught! All edits reverted. DB state preserved!</div>
                    </div>
                  </div>
                )}
              </div>
              {L.msg && (
                <div className={`result-box ${L.st === 'ok' ? 'ok' : 'fail'}`}>
                  <strong>{L.st === 'ok' ? '✅ COMMITTED' : '❌ ROLLED BACK'}:</strong> {L.msg}
                </div>
              )}
            </>
          ) : (
            <div className="empty-state">
              <div className="ei">⚡</div>
              <div className="em">Execute a procedure or transaction to see the ACID pipeline animate here</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
