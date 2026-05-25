import React, { useState, useEffect } from 'react';
import { getArtistStyle, getAlbumArt, fmtDur, fmtPlays, PLAYLIST_STYLES } from '../lib/artistStyles';
import type { DatabaseEngine, Song } from '../lib/DatabaseEngine';
import type { ExternalTrack } from '../App';

interface Props {
  db: DatabaseEngine;
  currentTrack: Song | null;
  extTrack: ExternalTrack | null;
  isPlaying: boolean;
  onPlay: (song: Song, queue?: Song[]) => void;
  onPlayExt: (t: ExternalTrack) => void;
  onAddToPlaylist: (songId: number) => void;
  onLike: (songId: number) => void;
  likedIds: Set<number>;
  likedExtIds: Set<number>;
  onLikeExt: (t: ExternalTrack) => void;
  recentExtPlayed: ExternalTrack[];
  extTracksMap: Map<number, ExternalTrack>;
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

function HeartIcon({ filled }: { filled: boolean }) {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24"
      fill={filled ? 'var(--pink)' : 'none'}
      stroke={filled ? 'var(--pink)' : 'var(--t3)'}
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
    </svg>
  );
}

function fmtDaily(n: number) {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M/day';
  if (n >= 1_000) return Math.round(n / 1_000) + 'K/day';
  return n + '/day';
}

// Spotify Global Top 25 (2026) — enriched via iTunes search
const SPOTIFY_TOP_25_2026: Array<{ title: string; artist: string; genre: string }> = [
  { title: 'APT.',               artist: 'Bruno Mars',       genre: 'Pop' },
  { title: 'Abracadabra',        artist: 'Lady Gaga',        genre: 'Pop' },
  { title: 'Luther',             artist: 'Kendrick Lamar',   genre: 'Hip-Hop/Rap' },
  { title: 'Die With A Smile',   artist: 'Lady Gaga',        genre: 'Pop' },
  { title: 'Espresso',           artist: 'Sabrina Carpenter',genre: 'Pop' },
  { title: 'Beautiful Things',   artist: 'Benson Boone',     genre: 'Pop' },
  { title: 'Not Like Us',        artist: 'Kendrick Lamar',   genre: 'Hip-Hop/Rap' },
  { title: 'Birds of a Feather', artist: 'Billie Eilish',    genre: 'Alternative' },
  { title: 'Good Luck, Babe!',   artist: 'Chappell Roan',    genre: 'Pop' },
  { title: "That's So True",     artist: 'Gracie Abrams',    genre: 'Pop' },
  { title: 'Please Please Please',artist: 'Sabrina Carpenter',genre: 'Pop' },
  { title: 'A Bar Song (Tipsy)', artist: 'Shaboozey',        genre: 'Country' },
  { title: 'Timeless',           artist: 'The Weeknd',       genre: 'R&B/Soul' },
  { title: 'Nokia',              artist: 'Drake',            genre: 'Hip-Hop/Rap' },
  { title: 'Too Sweet',          artist: 'Hozier',           genre: 'Alternative' },
  { title: 'I Had Some Help',    artist: 'Post Malone',      genre: 'Country' },
  { title: 'Taste',              artist: 'Sabrina Carpenter',genre: 'Pop' },
  { title: 'Lose Control',       artist: 'Teddy Swims',      genre: 'R&B/Soul' },
  { title: 'Million Dollar Baby',artist: 'Tommy Richman',    genre: 'Hip-Hop/Rap' },
  { title: 'Nasty',              artist: 'Tinashe',          genre: 'R&B/Soul' },
  { title: 'Yes, And?',          artist: 'Ariana Grande',    genre: 'Pop' },
  { title: '3:AM',               artist: 'SZA',              genre: 'R&B/Soul' },
  { title: 'Sailor Song',        artist: 'Gigi Perez',       genre: 'Alternative' },
  { title: 'Sticky',             artist: 'Shaboozey',        genre: 'Country' },
  { title: 'Agora Hills',        artist: 'Doja Cat',         genre: 'Hip-Hop/Rap' },
];

async function enrichFromItunes(title: string, artist: string): Promise<{ artwork: string; preview_url: string | null; id: number }> {
  try {
    const q = encodeURIComponent(`${title} ${artist}`);
    const res = await fetch(`https://itunes.apple.com/search?term=${q}&entity=song&media=music&limit=1`, { signal: AbortSignal.timeout(6000) });
    const data = await res.json() as { results?: Array<{ trackId: number; artworkUrl100?: string; previewUrl?: string }> };
    const r = data.results?.[0];
    return {
      id: r?.trackId ?? Math.abs(title.split('').reduce((a, c) => a + c.charCodeAt(0), 0)),
      artwork: r?.artworkUrl100?.replace('100x100bb', '400x400bb') ?? '',
      preview_url: r?.previewUrl ?? null,
    };
  } catch {
    return { id: Math.abs(title.split('').reduce((a, c) => a + c.charCodeAt(0), 0)), artwork: '', preview_url: null };
  }
}

export default function HomePage({ db, currentTrack, extTrack, isPlaying, onPlay, onPlayExt, onAddToPlaylist, onLike, likedIds, likedExtIds, onLikeExt, recentExtPlayed, onOpenPlaylist }: Props) {
  const tracks = db.getSongs();
  const recentlyPlayed = db.getRecentlyPlayed();
  const likedSongs = db.getLikedSongs();
  const playlists = db.getPlaylists();

  const [trendingTracks, setTrendingTracks] = useState<ExternalTrack[]>(() => {
    try {
      const cached = localStorage.getItem('zera_trending_2026');
      if (cached) return JSON.parse(cached) as ExternalTrack[];
    } catch { /* ignore */ }
    return [];
  });
  const [trendingLoading, setTrendingLoading] = useState(trendingTracks.length === 0);

  useEffect(() => {
    if (trendingTracks.length > 0) { setTrendingLoading(false); return; }
    setTrendingLoading(true);
    (async () => {
      const results = await Promise.all(
        SPOTIFY_TOP_25_2026.map(async (s, idx) => {
          const info = await enrichFromItunes(s.title, s.artist);
          return {
            id: info.id || idx + 90000,
            title: s.title,
            artist: s.artist,
            album: '',
            artwork: info.artwork,
            preview_url: info.preview_url,
            duration_ms: 0,
            genre: s.genre,
          } as ExternalTrack;
        })
      );
      setTrendingTracks(results);
      localStorage.setItem('zera_trending_2026', JSON.stringify(results));
      setTrendingLoading(false);
    })();
  }, []);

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

  type RecentItem = { type: 'ext'; track: ExternalTrack } | { type: 'lib'; song: Song };
  const mergedRecent: RecentItem[] = [
    ...recentExtPlayed.map(t => ({ type: 'ext' as const, track: t })),
    ...recentlyPlayed.map(s => ({ type: 'lib' as const, song: s })),
  ].slice(0, 8);

  return (
    <div className="page">
      {/* ── Quick Access Playlist Cards ── */}
      <div className="quick-pl-row mb20">
        {topPlaylists.map(pl => {
          const thumbs = pl.songs.slice(0, 4).map(s => getAlbumArt(s.album_id)).filter(Boolean);
          return (
            <div key={pl.id} className="quick-pl-card"
              onClick={() => { if (pl.id !== -1) onOpenPlaylist(pl.id); else if (pl.songs.length > 0) onPlay(pl.songs[0], pl.songs); }}
              style={{ cursor: 'pointer' }}>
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
      {mergedRecent.length > 0 && (
        <div className="mb20">
          <div className="sec-title mb12">Recently Played</div>
          <div className="recs-row">
            {mergedRecent.map((item, idx) => {
              if (item.type === 'ext') {
                const t = item.track;
                const playing = extTrack?.id === t.id && isPlaying;
                return (
                  <div key={`ext-${t.id}-${idx}`} className="rec-card" onClick={() => t.preview_url && onPlayExt(t)}>
                    <div className="rec-art" style={{ boxShadow: playing ? '0 4px 20px rgba(0,212,255,0.4)' : undefined }}>
                      {t.artwork
                        ? <img src={t.artwork} alt="" style={{ width: 146, height: 146, objectFit: 'cover', borderRadius: 16, display: 'block' }} loading="lazy" />
                        : <div style={{ width: 146, height: 146, borderRadius: 16, background: 'var(--grad)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32 }}>♫</div>
                      }
                      <div className="rec-overlay">
                        <button className="rec-overlay-btn">
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="white"><polygon points="5 3 19 12 5 21 5 3"/></svg>
                        </button>
                      </div>
                    </div>
                    <div className="rec-title">{t.title}</div>
                    <div className="rec-meta">{t.artist}</div>
                  </div>
                );
              } else {
                const s = item.song;
                const st = getArtistStyle(s.album_id);
                return (
                  <div key={`lib-${s.song_id}`} className="rec-card" onClick={() => onPlay(s)}>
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
              }
            })}
          </div>
        </div>
      )}

      {/* ── You Might Also Like / Recommended ── */}
      {(() => {
        const recentArtists = new Set([
          ...recentExtPlayed.map(t => t.artist.toLowerCase()),
          ...recentlyPlayed.map(s => s.artist_name.toLowerCase()),
        ]);
        let recs: typeof tracks;
        if (recentArtists.size > 0) {
          const byArtist = tracks.filter(s => recentArtists.has(s.artist_name.toLowerCase()));
          const others   = tracks.filter(s => !recentArtists.has(s.artist_name.toLowerCase()));
          recs = [...byArtist, ...others].slice(0, 8);
        } else {
          recs = tracks.slice(0, 8);
        }
        const title = recentArtists.size > 0 ? 'You Might Also Like' : 'Recommended For You';
        return (
          <div className="mb20">
            <div className="sec-title mb12">{title}</div>
            <div className="recs-row">
              {recs.map(s => {
                const st = getArtistStyle(s.album_id);
                const isArtistMatch = recentArtists.has(s.artist_name.toLowerCase());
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
                    <div className="rec-meta" style={{ color: isArtistMatch ? 'var(--cyan)' : undefined }}>
                      {s.artist_name} · {fmtPlays(s.play_count)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* ── Trending Today — Spotify Global Top 25 (2026) ── */}
      <div>
        <div className="sec-title mb12" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          Trending Today
          <span style={{ fontSize: 9, color: '#1DB954', background: 'rgba(29,185,84,0.12)', border: '1px solid rgba(29,185,84,0.3)', padding: '2px 8px', borderRadius: 20, fontWeight: 700, letterSpacing: 1 }}>
            {trendingLoading ? 'LOADING…' : '♫ SPOTIFY 2026'}
          </span>
        </div>
        <div className="song-list">
          {(trendingLoading ? SPOTIFY_TOP_25_2026.map((s, i) => ({ id: i + 90000, title: s.title, artist: s.artist, album: '', artwork: '', preview_url: null, duration_ms: 0, genre: s.genre } as ExternalTrack)) : trendingTracks).map((t, i) => {
            const playing = extTrack?.id === t.id && isPlaying;
            const liked = likedExtIds.has(t.id);
            const numGlow = i === 0 ? '0 0 12px rgba(0,212,255,1)' : i < 3 ? '0 0 8px rgba(0,212,255,0.7)' : 'none';
            const numOpacity = i < 3 ? 1 : i < 10 ? 0.7 : 0.45;

            return (
              <div
                key={t.id}
                className={`sr${playing ? ' playing' : ''}${!t.preview_url && !trendingLoading ? ' sr-dim' : ''}`}
                onClick={() => t.preview_url && onPlayExt(t)}
              >
                <div className="sr-num">
                  {playing
                    ? <svg width="12" height="12" viewBox="0 0 24 24" fill="var(--cyan)"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>
                    : <span style={{ color: 'var(--cyan)', fontWeight: i < 3 ? 800 : 500, opacity: numOpacity, textShadow: numGlow }}>{i + 1}</span>
                  }
                </div>
                <div style={{ width: 40, height: 40, borderRadius: 8, overflow: 'hidden', flexShrink: 0, background: 'var(--card)' }}>
                  {t.artwork
                    ? <img src={t.artwork} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} loading="lazy" />
                    : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>♫</div>
                  }
                </div>
                <div className="sr-info">
                  <div className="sr-title">{t.title}</div>
                  <div className="sr-artist">{t.artist}</div>
                </div>
                <div className="sr-genre" style={{ fontSize: 10 }}>{t.genre}</div>
                <div style={{ fontSize: 11, color: trendingLoading ? 'var(--t3)' : t.preview_url ? 'var(--cyan)' : 'var(--t3)', flexShrink: 0, minWidth: 48, textAlign: 'right' }}>
                  {trendingLoading ? '…' : t.preview_url ? '▶ 30s' : '—'}
                </div>
                <button
                  className={`like-btn${liked ? ' liked' : ''}`}
                  onClick={e => { e.stopPropagation(); if (!trendingLoading) onLikeExt(t); }}
                  title={liked ? 'Unlike' : 'Like'}
                  disabled={trendingLoading}
                >
                  <HeartIcon filled={liked} />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
