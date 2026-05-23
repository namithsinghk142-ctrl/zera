import React from 'react';
import { getArtistStyle, fmtDur, fmtPlays } from '../lib/artistStyles';
import type { DatabaseEngine } from '../lib/DatabaseEngine';
import type { Song } from '../lib/DatabaseEngine';

interface Props {
  db: DatabaseEngine;
  currentTrack: Song | null;
  isPlaying: boolean;
  onPlay: (song: Song) => void;
  onAddToPlaylist: (songId: number) => void;
}

export default function HomePage({ db, currentTrack, isPlaying, onPlay, onAddToPlaylist }: Props) {
  const tracks = db.getSongs();
  const logs = [...db.sqlLogs].reverse().slice(0, 25);
  const ct = currentTrack;
  const st = ct ? getArtistStyle(ct.album_id) : null;
  const on = isPlaying && ct;

  return (
    <div className="page">
      <div className="home-grid">
        <div>
          {/* Now Playing */}
          <div className="np-banner">
            <div className="np-art" style={{ background: st ? st.grad : 'linear-gradient(135deg,#1a1b2e,#0c0d18)' }}>
              {ct ? st!.e : '🎵'}
            </div>
            <div className="np-info">
              <div className="np-lbl">{on ? '● NOW STREAMING' : 'SELECT A TRACK TO PLAY'}</div>
              <div className="np-title">{ct ? ct.song_title : 'Welcome to SonicBase'}</div>
              <div className="np-artist">{ct ? ct.artist_name : 'Your transparent, SQL-powered music engine'}</div>
              <div className={`big-wave${on ? ' on' : ''}`}>
                {Array(12).fill(null).map((_, i) => <div key={i} className="wb" />)}
              </div>
            </div>
          </div>

          {/* Recommendations */}
          <div className="mb20">
            <div className="sec-title">🔮 Recommended For You <span className="bdg b-p">PYTHON ENGINE</span></div>
            <div className="recs-row">
              {tracks.slice(0, 8).map(s => {
                const sty = getArtistStyle(s.album_id);
                return (
                  <div key={s.song_id} className="rec-card" onClick={() => onPlay(s)}>
                    <div className="rec-art" style={{ background: sty.grad, boxShadow: `0 4px 20px ${sty.glow}` }}>
                      <span>{sty.e}</span>
                      <div className="rec-overlay">
                        <button className="rec-overlay-btn">▶</button>
                      </div>
                    </div>
                    <div className="rec-title">{s.song_title}</div>
                    <div className="rec-meta">{s.artist_name} · {fmtPlays(s.play_count)}</div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Trending */}
          <div>
            <div className="sec-title">📊 Trending Tracks <span className="bdg b-c">RDBMS VIEW</span></div>
            <div className="gc" style={{ padding: '8px' }}>
              <div className="song-list">
                {tracks.slice(0, 13).map((s, i) => {
                  const sty = getArtistStyle(s.album_id);
                  const playing = currentTrack?.song_id === s.song_id && isPlaying;
                  return (
                    <div key={s.song_id} className={`sr${playing ? ' playing' : ''}`} onClick={() => onPlay(s)}>
                      <div className="sr-num">{playing ? '♫' : i + 1}</div>
                      <div className="sr-art" style={{ background: sty.grad }}>{sty.e}</div>
                      <div className="sr-info">
                        <div className="sr-title">{s.song_title}</div>
                        <div className="sr-artist">{s.artist_name}</div>
                      </div>
                      <div className="sr-genre">{s.genre}</div>
                      <div className="sr-dur">{fmtDur(s.duration_seconds)}</div>
                      <button
                        className="add-btn"
                        onClick={e => { e.stopPropagation(); onAddToPlaylist(s.song_id); }}
                        title="Add to playlist"
                      >+</button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* LIVE LOG */}
        <div className="log-col">
          <div className="log-hdr">
            <div className="pulse" />
            <div className="log-ttl">DBMS LIVE QUERY LOG</div>
          </div>
          <div className="log-body">
            {logs.length === 0 ? (
              <div className="log-empty">
                ⚡ Play songs, add to playlists, or run transactions to watch live SQL stream here...
              </div>
            ) : (
              logs.map((l, i) => (
                <div key={i} className="log-entry">
                  <div className="log-top">
                    <span className="log-ts">{l.timestamp} ({l.duration_ms}ms)</span>
                    <span className={`log-st ${l.status.toLowerCase()}`}>{l.status.toUpperCase()}</span>
                  </div>
                  <div className="log-sql">{l.statement}</div>
                  {l.details && <div className="log-det">{l.details}</div>}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
