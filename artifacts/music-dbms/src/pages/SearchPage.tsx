import React, { useState, useEffect, useRef } from 'react';
import { getAlbumArt, getArtistStyle, fmtDur } from '../lib/artistStyles';
import type { DatabaseEngine, Song } from '../lib/DatabaseEngine';
import type { ExternalTrack } from '../App';

interface Props {
  db: DatabaseEngine;
  currentTrack: Song | null;
  isPlaying: boolean;
  onPlay: (song: Song) => void;
  onPlayExt: (t: ExternalTrack) => void;
  extTrack: ExternalTrack | null;
  onLike?: (songId: number) => void;
  likedIds?: Set<number>;
  likedExtIds?: Set<number>;
  onLikeExt?: (t: ExternalTrack) => void;
  onAddToPlaylist?: (songId: number) => void;
  onAddExtToPlaylist?: (t: ExternalTrack) => void;
}

function fmtMs(ms: number) {
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function IcHeart({ filled }: { filled: boolean }) {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill={filled ? 'var(--pink)' : 'none'} stroke={filled ? 'var(--pink)' : 'var(--t3)'} strokeWidth="2">
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
    </svg>
  );
}

function IcPlus() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--t3)" strokeWidth="2.5" strokeLinecap="round">
      <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
    </svg>
  );
}

export default function SearchPage({ db, currentTrack, isPlaying, onPlay, onPlayExt, extTrack, onLike, likedIds = new Set(), likedExtIds = new Set(), onLikeExt, onAddToPlaylist, onAddExtToPlaylist }: Props) {
  const [query, setQuery]     = useState('');
  const [results, setResults] = useState<ExternalTrack[]>([]);
  const [loading, setLoading] = useState(false);
  const [tab, setTab]         = useState<'global' | 'library'>('global');
  const debounce              = useRef<ReturnType<typeof setTimeout> | null>(null);

  const localSongs = db.getSongs();

  useEffect(() => {
    if (debounce.current) clearTimeout(debounce.current);
    if (!query.trim() || query.length < 2) { setResults([]); return; }
    setLoading(true);
    debounce.current = setTimeout(async () => {
      try {
        const url = `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&entity=song&media=music&limit=25`;
        const r = await fetch(url, { signal: AbortSignal.timeout(8000) });
        const data = await r.json() as {
          results?: Array<{
            trackId: number; trackName: string; artistName: string;
            collectionName: string; artworkUrl100: string;
            previewUrl?: string; trackTimeMillis: number; primaryGenreName: string;
          }>;
        };
        setResults((data.results ?? []).map(t => ({
          id: t.trackId,
          title: t.trackName,
          artist: t.artistName,
          album: t.collectionName,
          artwork: t.artworkUrl100?.replace('100x100bb', '400x400bb'),
          preview_url: t.previewUrl ?? null,
          duration_ms: t.trackTimeMillis,
          genre: t.primaryGenreName,
        })));
      } catch { setResults([]); }
      setLoading(false);
    }, 400);
  }, [query]);

  const libFiltered = query.trim()
    ? localSongs.filter(s =>
        s.song_title.toLowerCase().includes(query.toLowerCase()) ||
        s.artist_name.toLowerCase().includes(query.toLowerCase()) ||
        s.genre.toLowerCase().includes(query.toLowerCase()))
    : localSongs;

  return (
    <div className="page">
      <div className="search-wrap">
        <svg className="s-icon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="var(--t3)" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input
          autoFocus
          type="text"
          className="search-input-big"
          placeholder="Artists, songs, podcasts — worldwide…"
          value={query}
          onChange={e => setQuery(e.target.value)}
        />
        {query && <button onClick={() => setQuery('')} style={{ position: 'absolute', right: 16, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--t3)', cursor: 'pointer', fontSize: 18, lineHeight: 1 }}>✕</button>}
      </div>

      {query.length >= 2 && (
        <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
          <button className={`chip${tab === 'global' ? ' on' : ''}`} onClick={() => setTab('global')}>🌍 Worldwide</button>
          <button className={`chip${tab === 'library' ? ' on' : ''}`} onClick={() => setTab('library')}>📀 My Library ({libFiltered.length})</button>
        </div>
      )}

      {/* Empty state — show full library */}
      {!query && (
        <div>
          <div className="sec-title mb12">Your Library</div>
          <div className="gc" style={{ padding: '6px' }}>
            <div className="song-list">
              {localSongs.map((s, i) => {
                const playing = currentTrack?.song_id === s.song_id && isPlaying;
                return (
                  <SongRow
                    key={s.song_id} song={s} idx={i} playing={playing}
                    onPlay={() => onPlay(s)}
                    liked={likedIds.has(s.song_id)}
                    onLike={() => onLike?.(s.song_id)}
                    onAdd={() => onAddToPlaylist?.(s.song_id)}
                  />
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Global results */}
      {query.length >= 2 && tab === 'global' && (
        loading
          ? <div className="empty-state"><div style={{ fontSize: 28, marginBottom: 12 }}>⏳</div><div className="em">Searching worldwide…</div></div>
          : results.length === 0
            ? <div className="empty-state"><div className="ei">🔭</div><div className="em">No results for "{query}"</div></div>
            : <>
                {results.slice(0, 6).length > 0 && (
                  <div className="mb20">
                    <div className="sec-title mb12">Top Results</div>
                    <div className="recs-row">
                      {results.slice(0, 6).map(t => (
                        <div key={t.id} className="rec-card" onClick={() => t.preview_url && onPlayExt(t)}>
                          <div className="rec-art" style={{ opacity: t.preview_url ? 1 : 0.5 }}>
                            <img src={t.artwork} alt="" style={{ width: 146, height: 146, objectFit: 'cover', borderRadius: 16, display: 'block' }} loading="lazy" />
                            {t.preview_url && <div className="rec-overlay"><button className="rec-overlay-btn"><svg width="18" height="18" viewBox="0 0 24 24" fill="white"><polygon points="5 3 19 12 5 21 5 3"/></svg></button></div>}
                          </div>
                          <div className="rec-title">{t.title}</div>
                          <div className="rec-meta">{t.artist}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                <div className="sec-title mb12">{results.length} songs</div>
                <div className="gc" style={{ padding: '6px' }}>
                  <div className="song-list">
                    {results.map((t, i) => {
                      const playing = extTrack?.id === t.id && isPlaying;
                      return (
                        <div key={t.id} className={`sr${playing ? ' playing' : ''}${!t.preview_url ? ' sr-dim' : ''}`}>
                          <div className="sr-num" onClick={() => t.preview_url && onPlayExt(t)}>
                            {playing
                              ? <svg width="12" height="12" viewBox="0 0 24 24" fill="var(--cyan)"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>
                              : i + 1}
                          </div>
                          <img src={t.artwork} alt="" onClick={() => t.preview_url && onPlayExt(t)} style={{ width: 40, height: 40, borderRadius: 8, objectFit: 'cover', flexShrink: 0, cursor: t.preview_url ? 'pointer' : 'default' }} loading="lazy" />
                          <div className="sr-info" onClick={() => t.preview_url && onPlayExt(t)} style={{ cursor: t.preview_url ? 'pointer' : 'default' }}>
                            <div className="sr-title">{t.title}</div>
                            <div className="sr-artist">{t.artist} · {t.album}</div>
                          </div>
                          <div className="sr-genre">{t.genre}</div>
                          <div className="sr-dur">{t.preview_url ? '▶ 30s' : fmtMs(t.duration_ms)}</div>
                          <div className="sr-actions">
                            <button
                              className={`sr-action-btn liked-btn${likedExtIds.has(t.id) ? ' liked' : ''}`}
                              title={likedExtIds.has(t.id) ? 'Unlike' : 'Like'}
                              onClick={e => { e.stopPropagation(); onLikeExt?.(t); }}
                            >
                              <IcHeart filled={likedExtIds.has(t.id)} />
                            </button>
                            <button
                              className="sr-action-btn add-btn"
                              title="Add to playlist"
                              onClick={e => { e.stopPropagation(); onAddExtToPlaylist?.(t); }}
                            >
                              <IcPlus />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
      )}

      {/* Library tab */}
      {query.length >= 2 && tab === 'library' && (
        libFiltered.length === 0
          ? <div className="empty-state"><div className="ei">📭</div><div className="em">No matches in your library</div></div>
          : <div className="gc" style={{ padding: '6px' }}>
              <div className="song-list">
                {libFiltered.map((s, i) => {
                  const playing = currentTrack?.song_id === s.song_id && isPlaying;
                  return (
                    <SongRow
                      key={s.song_id} song={s} idx={i} playing={playing}
                      onPlay={() => onPlay(s)}
                      liked={likedIds.has(s.song_id)}
                      onLike={() => onLike?.(s.song_id)}
                      onAdd={() => onAddToPlaylist?.(s.song_id)}
                    />
                  );
                })}
              </div>
            </div>
      )}
    </div>
  );
}

function SongRow({ song: s, idx: i, playing, onPlay, liked, onLike, onAdd }: {
  song: Song; idx: number; playing: boolean; onPlay: () => void;
  liked: boolean; onLike: () => void; onAdd: () => void;
}) {
  const art = getAlbumArt(s.album_id);
  const st  = getArtistStyle(s.album_id);
  return (
    <div className={`sr${playing ? ' playing' : ''}`}>
      <div className="sr-num" onClick={onPlay} style={{ cursor: 'pointer' }}>
        {playing
          ? <svg width="12" height="12" viewBox="0 0 24 24" fill="var(--cyan)"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>
          : i + 1}
      </div>
      <div onClick={onPlay} style={{ width: 40, height: 40, borderRadius: 8, overflow: 'hidden', background: st.grad, flexShrink: 0, cursor: 'pointer' }}>
        {art && <img src={art} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} loading="lazy" />}
      </div>
      <div className="sr-info" onClick={onPlay} style={{ cursor: 'pointer' }}>
        <div className="sr-title">{s.song_title}</div>
        <div className="sr-artist">{s.artist_name}</div>
      </div>
      <div className="sr-genre">{s.genre}</div>
      <div className="sr-dur">{fmtDur(s.duration_seconds)}</div>
      <div className="sr-actions">
        <button
          className={`sr-action-btn liked-btn${liked ? ' liked' : ''}`}
          title="Like"
          onClick={e => { e.stopPropagation(); onLike(); }}
        >
          <IcHeart filled={liked} />
        </button>
        <button className="sr-action-btn add-btn" title="Add to playlist" onClick={e => { e.stopPropagation(); onAdd(); }}>
          <IcPlus />
        </button>
      </div>
    </div>
  );
}
