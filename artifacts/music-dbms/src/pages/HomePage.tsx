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

export default function HomePage({ db, currentTrack, extTrack, isPlaying, onPlay, onPlayExt, onAddToPlaylist, onLike, likedIds, likedExtIds, onLikeExt, recentExtPlayed, onOpenPlaylist }: Props) {
  const tracks = db.getSongs();
  const recentlyPlayed = db.getRecentlyPlayed();
  const likedSongs = db.getLikedSongs();
  const playlists = db.getPlaylists();

  const [trendingTracks, setTrendingTracks] = useState<ExternalTrack[]>([]);
  const [trendingLoading, setTrendingLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        setTrendingLoading(true);
        const res = await fetch(
          'https://itunes.apple.com/us/rss/topsongs/limit=25/json',
          { signal: AbortSignal.timeout(10000) }
        );
        if (!res.ok) throw new Error('feed failed');
        const data = await res.json() as {
          feed: {
            entry: Array<{
              id: { attributes: { 'im:id': string } };
              'im:name': { label: string };
              'im:artist': { label: string };
              'im:image': Array<{ label: string }>;
              category: { attributes: { term: string } };
            }>
          }
        };
        const entries = data.feed?.entry ?? [];
        if (!entries.length) throw new Error('No entries');

        const ids = entries.map(e => e.id.attributes['im:id']).join(',');
        const lookupRes = await fetch(
          `https://itunes.apple.com/lookup?id=${ids}`,
          { signal: AbortSignal.timeout(10000) }
        );
        const lookupData = await lookupRes.json() as {
          results: Array<{ trackId: number; previewUrl?: string; trackTimeMillis?: number; collectionName?: string; primaryGenreName?: string }>
        };
        const infoMap = new Map<string, { preview_url: string | null; genre: string; album: string }>();
        for (const r of lookupData.results ?? []) {
          infoMap.set(String(r.trackId), {
            preview_url: r.previewUrl ?? null,
            genre: r.primaryGenreName ?? '',
            album: r.collectionName ?? '',
          });
        }

        setTrendingTracks(entries.map(e => {
          const trackId = e.id.attributes['im:id'];
          const info = infoMap.get(trackId);
          const images = e['im:image'] ?? [];
          const artwork = (images[images.length - 1]?.label ?? '').replace('170x170', '400x400');
          return {
            id: Number(trackId),
            title: e['im:name'].label,
            artist: e['im:artist'].label,
            album: info?.album ?? '',
            artwork,
            preview_url: info?.preview_url ?? null,
            duration_ms: 0,
            genre: info?.genre ?? e.category?.attributes?.term ?? '',
          };
        }));
      } catch {
        setTrendingTracks([]);
      } finally {
        setTrendingLoading(false);
      }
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

  // Merge recently played: external (most recent first), then library, up to 8 total
  type RecentItem = { type: 'ext'; track: ExternalTrack } | { type: 'lib'; song: Song };
  const mergedRecent: RecentItem[] = [
    ...recentExtPlayed.map(t => ({ type: 'ext' as const, track: t })),
    ...recentlyPlayed.map(s => ({ type: 'lib' as const, song: s })),
  ].slice(0, 8);

  const displayTrending = trendingTracks.length > 0 ? trendingTracks : tracks.map(s => ({
    id: s.song_id,
    title: s.song_title,
    artist: s.artist_name,
    album: s.album_title,
    artwork: getAlbumArt(s.album_id) ?? '',
    preview_url: s.audio_url,
    duration_ms: s.duration_seconds * 1000,
    genre: s.genre,
  } as ExternalTrack));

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
                  <div key={`ext-${t.id}`} className="rec-card" onClick={() => t.preview_url && onPlayExt(t)}>
                    <div className="rec-art" style={{ boxShadow: playing ? '0 4px 20px rgba(0,212,255,0.4)' : undefined }}>
                      <img src={t.artwork} alt="" style={{ width: 146, height: 146, objectFit: 'cover', borderRadius: 16, display: 'block' }} loading="lazy" />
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

      {/* ── Recommended For You ── */}
      <div className="mb20">
        <div className="sec-title mb12">{mergedRecent.length === 0 ? 'Recommended For You' : 'You Might Also Like'}</div>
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

      {/* ── Trending Today (real iTunes chart) ── */}
      <div>
        <div className="sec-title mb12" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          Trending Today
          <span style={{ fontSize: 9, color: 'var(--cyan)', background: 'rgba(0,212,255,0.1)', border: '1px solid rgba(0,212,255,0.2)', padding: '2px 8px', borderRadius: 20, fontWeight: 700, letterSpacing: 1 }}>
            {trendingLoading ? 'LOADING…' : 'LIVE'}
          </span>
        </div>
        <div className="song-list">
          {displayTrending.map((t, i) => {
            const isLibFallback = trendingTracks.length === 0;
            const libSong = isLibFallback ? tracks[i] : null;
            const playing = isLibFallback
              ? currentTrack?.song_id === libSong?.song_id && isPlaying
              : extTrack?.id === t.id && isPlaying;
            const liked = isLibFallback ? likedIds.has(t.id) : likedExtIds.has(t.id);
            const numColor = 'var(--cyan)';
            const numWeight = i < 3 ? 800 : 500;
            const numOpacity = i < 3 ? 1 : i < 10 ? 0.75 : 0.5;
            const numGlow = i < 3 ? '0 0 8px rgba(0,212,255,0.8)' : 'none';

            return (
              <div
                key={t.id}
                className={`sr${playing ? ' playing' : ''}${!t.preview_url && !isLibFallback ? ' sr-dim' : ''}`}
                onClick={() => {
                  if (isLibFallback && libSong) onPlay(libSong);
                  else if (t.preview_url) onPlayExt(t);
                }}
              >
                <div className="sr-num">
                  {playing
                    ? <svg width="12" height="12" viewBox="0 0 24 24" fill="var(--cyan)"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>
                    : <span style={{ color: numColor, fontWeight: numWeight, opacity: numOpacity, textShadow: numGlow }}>{i + 1}</span>
                  }
                </div>
                <div style={{ width: 40, height: 40, borderRadius: 8, overflow: 'hidden', flexShrink: 0 }}>
                  {t.artwork
                    ? <img src={t.artwork} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} loading="lazy" />
                    : isLibFallback && libSong ? <AlbumArt albumId={libSong.album_id} size={40} radius={8} /> : null
                  }
                </div>
                <div className="sr-info">
                  <div className="sr-title">{t.title}</div>
                  <div className="sr-artist">{t.artist}</div>
                </div>
                <div className="sr-genre" style={{ fontSize: 10 }}>{t.genre}</div>
                {isLibFallback && libSong ? (
                  <div className="sr-daily">{fmtDaily(libSong.daily_plays)}</div>
                ) : (
                  <div style={{ fontSize: 11, color: 'var(--t3)', flexShrink: 0, minWidth: 48, textAlign: 'right' }}>
                    {t.preview_url ? '▶ 30s' : '—'}
                  </div>
                )}
                <button
                  className={`like-btn${liked ? ' liked' : ''}`}
                  onClick={e => {
                    e.stopPropagation();
                    if (isLibFallback && libSong) onLike(libSong.song_id);
                    else onLikeExt(t);
                  }}
                  title={liked ? 'Unlike' : 'Like'}
                >
                  <HeartIcon filled={liked} />
                </button>
                {isLibFallback && libSong && (
                  <button className="add-btn" onClick={e => { e.stopPropagation(); onAddToPlaylist(libSong.song_id); }}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
