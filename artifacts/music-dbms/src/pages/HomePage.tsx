import React from 'react';
import { getArtistStyle, getAlbumArt, fmtDur, fmtPlays } from '../lib/artistStyles';
import type { DatabaseEngine, Song } from '../lib/DatabaseEngine';

interface Props {
  db: DatabaseEngine;
  currentTrack: Song | null;
  isPlaying: boolean;
  onPlay: (song: Song) => void;
  onAddToPlaylist: (songId: number) => void;
}

function AlbumArt({ albumId, size = 146, radius = 16, className = '' }: { albumId: number; size?: number; radius?: number; className?: string }) {
  const art = getAlbumArt(albumId);
  const st = getArtistStyle(albumId);
  return (
    <div style={{ width: size, height: size, borderRadius: radius, overflow: 'hidden', background: st.grad, flexShrink: 0 }} className={className}>
      {art && <img src={art} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} loading="lazy" />}
    </div>
  );
}

export default function HomePage({ db, currentTrack, isPlaying, onPlay, onAddToPlaylist }: Props) {
  const tracks = db.getSongs();
  const logs = [...db.sqlLogs].reverse().slice(0, 20);
  const ct = currentTrack;
  const on = isPlaying && ct;

  return (
    <div className="page">
      <div className="home-grid">
        <div>
          {/* Now Playing Banner */}
          <div className="np-banner mb20">
            {ct
              ? <AlbumArt albumId={ct.album_id} size={110} radius={14} />
              : <div style={{ width: 110, height: 110, borderRadius: 14, background: 'rgba(255,255,255,0.04)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="1.5"><circle cx="9" cy="18" r="3"/><circle cx="20" cy="15" r="3"/><polyline points="12 18 12 2 23 5 23 15"/></svg>
                </div>
            }
            <div className="np-info">
              <div className="np-lbl">{on ? '● NOW PLAYING' : 'READY TO PLAY'}</div>
              <div className="np-title">{ct ? ct.song_title : 'Select a track'}</div>
              <div className="np-artist">{ct ? ct.artist_name : 'Your SQL-powered music engine'}</div>
              <div className={`big-wave${on ? ' on' : ''}`}>
                {Array(12).fill(null).map((_, i) => <div key={i} className="wb" />)}
              </div>
            </div>
          </div>

          {/* Recommendations */}
          <div className="mb20">
            <div className="sec-title">Recommended For You</div>
            <div className="recs-row">
              {tracks.slice(0, 8).map(s => {
                const st = getArtistStyle(s.album_id);
                return (
                  <div key={s.song_id} className="rec-card" onClick={() => onPlay(s)}>
                    <div className="rec-art" style={{ boxShadow: `0 4px 20px ${st.glow}` }}>
                      <AlbumArt albumId={s.album_id} size={146} radius={16} />
                      <div className="rec-overlay">
                        <button className="rec-overlay-btn">
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="white"><polygon points="5 3 19 12 5 21 5 3"/></svg>
                        </button>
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
            <div className="sec-title">Trending Tracks</div>
            <div className="gc" style={{ padding: '6px' }}>
              <div className="song-list">
                {tracks.slice(0, 13).map((s, i) => {
                  const playing = currentTrack?.song_id === s.song_id && isPlaying;
                  return (
                    <div key={s.song_id} className={`sr${playing ? ' playing' : ''}`} onClick={() => onPlay(s)}>
                      <div className="sr-num">{playing ? <svg width="12" height="12" viewBox="0 0 24 24" fill="var(--cyan)"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg> : i + 1}</div>
                      <div style={{ width: 36, height: 36, borderRadius: 8, overflow: 'hidden', flexShrink: 0 }}>
                        <AlbumArt albumId={s.album_id} size={36} radius={8} />
                      </div>
                      <div className="sr-info">
                        <div className="sr-title">{s.song_title}</div>
                        <div className="sr-artist">{s.artist_name}</div>
                      </div>
                      <div className="sr-genre">{s.genre}</div>
                      <div className="sr-dur">{fmtDur(s.duration_seconds)}</div>
                      <button className="add-btn" onClick={e => { e.stopPropagation(); onAddToPlaylist(s.song_id); }}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Live Log */}
        <div className="log-col">
          <div className="log-hdr">
            <div className="pulse" />
            <div className="log-ttl">LIVE SQL LOG</div>
          </div>
          <div className="log-body">
            {logs.length === 0
              ? <div className="log-empty">Play songs or manage playlists to see live SQL queries here</div>
              : logs.map((l, i) => (
                <div key={i} className="log-entry">
                  <div className="log-top">
                    <span className="log-ts">{l.timestamp} ({l.duration_ms}ms)</span>
                    <span className={`log-st ${l.status.toLowerCase()}`}>{l.status.toUpperCase()}</span>
                  </div>
                  <div className="log-sql">{l.statement}</div>
                  {l.details && <div className="log-det">{l.details}</div>}
                </div>
              ))
            }
          </div>
        </div>
      </div>
    </div>
  );
}
