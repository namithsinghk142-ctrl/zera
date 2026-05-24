import React from 'react';
import { getArtistStyle, getAlbumArt, fmtDur, fmtPlays, PLAYLIST_STYLES } from '../lib/artistStyles';
import type { DatabaseEngine, Song } from '../lib/DatabaseEngine';

interface Props {
  db: DatabaseEngine;
  currentTrack: Song | null;
  isPlaying: boolean;
  onPlay: (song: Song, queue?: Song[]) => void;
  onAddToPlaylist: (songId: number) => void;
  onLike: (songId: number) => void;
  likedIds: Set<number>;
  onOpenPlaylist: (id: number) => void;
}

function AlbumArt({ albumId, size = 146, radius = 16 }: { albumId: number; size?: number; radius?: number }) {
  const art = getAlbumArt(albumId);
  const st  = getArtistStyle(albumId);
  return (
    <div style={{ width: size, height: size, borderRadius: radius, overflow: 'hidden', background: st.grad, flexShrink: 0 }}>
      {art && <img src={art} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} loading="lazy" />}
    </div>
  );
}

function fmtDaily(n: number) {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M/day';
  if (n >= 1_000) return Math.round(n / 1_000) + 'K/day';
  return n + '/day';
}

export default function HomePage({ db, currentTrack, isPlaying, onPlay, onAddToPlaylist, onLike, likedIds, onOpenPlaylist }: Props) {
  const tracks = db.getSongs();
  const recentlyPlayed = db.getRecentlyPlayed();
  const likedSongs = db.getLikedSongs();

  const playlists = db.getPlaylists();

  const topPlaylists = [
    { id: -1, name: 'Liked Music', songs: likedSongs, grad: 'linear-gradient(135deg,#8B2BE2,#ff0055)', icon: '♥' },
    ...[...playlists].slice(0, 2).map((p, i) => ({
      id: p.playlist_id,
      name: p.playlist_name,
      songs: db.getPlaylistSongs(p.playlist_id),
      grad: PLAYLIST_STYLES[i % 4].grad,
      icon: '♫'
    }))
  ].slice(0, 3);

  return (
    <div className="page">
      {/* ── Quick Access Playlist Cards (top) ── */}
      <div className="quick-pl-row mb20">
        {topPlaylists.map(pl => {
          const thumbs = pl.songs.slice(0, 4).map(s => getAlbumArt(s.album_id)).filter(Boolean);
          return (
            <div key={pl.id} className="quick-pl-card" onClick={() => { if (pl.id !== -1) onOpenPlaylist(pl.id); else if (pl.songs.length > 0) onPlay(pl.songs[0], pl.songs); }} style={{ cursor: 'pointer' }}>
              <div className="quick-pl-art">
                {thumbs.length > 0
                  ? <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', width: '100%', height: '100%', borderRadius: 10, overflow: 'hidden' }}>
                      {[0,1,2,3].map(i => (
                        <div key={i} style={{ background: pl.grad, overflow: 'hidden' }}>
                          {thumbs[i] && <img src={thumbs[i]} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} loading="lazy" />}
                        </div>
                      ))}
                    </div>
                  : <div style={{ width: '100%', height: '100%', borderRadius: 10, background: pl.grad, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24 }}>{pl.icon}</div>
                }
              </div>
              <div className="quick-pl-info">
                <div className="quick-pl-name">{pl.name}</div>
                <div className="quick-pl-cnt">{pl.songs.length} songs</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Recently Played ── */}
      {recentlyPlayed.length > 0 && (
        <div className="mb20">
          <div className="sec-title mb12">Recently Played</div>
          <div className="recs-row">
            {recentlyPlayed.slice(0, 8).map(s => {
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
                  <div className="rec-meta">{s.artist_name}</div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Recommended For You ── */}
      <div className="mb20">
        <div className="sec-title mb12">{recentlyPlayed.length === 0 ? 'Recommended For You' : 'You Might Also Like'}</div>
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

      {/* ── Trending Tracks (by daily plays) ── */}
      <div>
        <div className="sec-title mb12">Trending Today</div>
        <div className="song-list">
          {tracks.map((s, i) => {
            const playing = currentTrack?.song_id === s.song_id && isPlaying;
            const liked   = likedIds.has(s.song_id);
            return (
              <div key={s.song_id} className={`sr${playing ? ' playing' : ''}`} onClick={() => onPlay(s)}>
                <div className="sr-num">
                  {playing
                    ? <svg width="12" height="12" viewBox="0 0 24 24" fill="var(--cyan)"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>
                    : <span style={{ color: i < 3 ? 'var(--cyan)' : 'var(--t3)', fontWeight: i < 3 ? 800 : 400 }}>{i + 1}</span>
                  }
                </div>
                <div style={{ width: 40, height: 40, borderRadius: 8, overflow: 'hidden', flexShrink: 0 }}>
                  <AlbumArt albumId={s.album_id} size={40} radius={8} />
                </div>
                <div className="sr-info">
                  <div className="sr-title">{s.song_title}</div>
                  <div className="sr-artist">{s.artist_name}</div>
                </div>
                <div className="sr-daily">{fmtDaily(s.daily_plays)}</div>
                <button
                  className={`like-btn${liked ? ' liked' : ''}`}
                  onClick={e => { e.stopPropagation(); onLike(s.song_id); }}
                  title={liked ? 'Unlike' : 'Like'}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill={liked ? 'var(--pink)' : 'none'} stroke={liked ? 'var(--pink)' : 'var(--t3)'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
                </button>
                <button className="add-btn" onClick={e => { e.stopPropagation(); onAddToPlaylist(s.song_id); }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
