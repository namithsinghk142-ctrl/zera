import { useState } from 'react';
import { getAlbumArt, getArtistStyle, fmtDur, PLAYLIST_STYLES } from '../lib/artistStyles';
import { db } from '../lib/DatabaseEngine';
import type { Song } from '../lib/DatabaseEngine';
import type { ExternalTrack } from '../App';

interface Props {
  playlistId: number;
  currentTrack: Song | null;
  extTrack: ExternalTrack | null;
  isPlaying: boolean;
  onPlay: (song: Song, queue?: Song[]) => void;
  onPlayExt: (t: ExternalTrack) => void;
  onClose: () => void;
  onChanged: () => void;
  likedIds?: Set<number>;
  onLike?: (songId: number) => void;
  likedExtIds?: Set<number>;
  onLikeExt?: (t: ExternalTrack) => void;
  extTracks?: ExternalTrack[];
  onRemoveExt?: (t: ExternalTrack) => void;
}

export default function PlaylistViewModal({ playlistId, currentTrack, extTrack, isPlaying, onPlay, onPlayExt, onClose, onChanged, likedIds = new Set(), onLike, likedExtIds = new Set(), onLikeExt, extTracks = [], onRemoveExt }: Props) {
  const [tab, setTab] = useState<'songs' | 'add'>('songs');
  const [query, setQuery] = useState('');

  const playlists = db.getPlaylists();
  const pl = playlists.find(p => p.playlist_id === playlistId);
  const plIdx = playlists.findIndex(p => p.playlist_id === playlistId);
  const style = PLAYLIST_STYLES[plIdx % 4] ?? PLAYLIST_STYLES[0];
  const songs = db.getPlaylistSongs(playlistId);
  const songIds = new Set(songs.map(s => s.song_id));

  const allSongs = db.getSongs();
  const filtered = allSongs.filter(s => {
    const q = query.toLowerCase();
    return (s.song_title.toLowerCase().includes(q) || s.artist_name.toLowerCase().includes(q));
  });

  function addSong(songId: number) {
    db.addSongSafely(playlistId, songId);
    onChanged();
  }

  function removeSong(songId: number) {
    db.removeSongFromPlaylist(playlistId, songId);
    onChanged();
  }

  return (
    <div className="popup-overlay" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="popup-box pl-view-box">

        {/* Header gradient */}
        <div className="pl-view-header" style={{ background: style.grad }}>
          <button className="icon-btn pl-back-btn" onClick={onClose}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="15 18 9 12 15 6"/>
            </svg>
          </button>
          <div className="pl-view-icon">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="white" opacity=".9">
              <path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>
            </svg>
          </div>
          <div className="pl-view-name">{pl?.playlist_name ?? 'Playlist'}</div>
          <div className="pl-view-meta">{songs.length} song{songs.length !== 1 ? 's' : ''}</div>
        </div>

        {/* Tab bar + Play All */}
        <div className="pl-view-actions">
          {songs.length > 0 && (
            <button className="exec-btn" style={{ flex: 1 }} onClick={() => { onPlay(songs[0], songs); onClose(); }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" style={{ marginRight: 6 }}>
                <polygon points="5 3 19 12 5 21 5 3"/>
              </svg>
              Play All
            </button>
          )}
          <div className="pl-tabs">
            <button className={`pl-tab${tab === 'songs' ? ' on' : ''}`} onClick={() => setTab('songs')}>
              Songs {songs.length > 0 && <span className="pl-tab-cnt">{songs.length}</span>}
            </button>
            <button className={`pl-tab${tab === 'add' ? ' on' : ''}`} onClick={() => { setTab('add'); setQuery(''); }}>
              + Add Songs
            </button>
          </div>
        </div>

        {/* Songs tab */}
        {tab === 'songs' && (
          <div className="pl-song-list">
            {songs.length === 0
              ? (
                <div className="empty-state" style={{ padding: '32px 0' }}>
                  <div style={{ fontSize: 28, marginBottom: 8 }}>🎵</div>
                  <div style={{ fontSize: 13, color: 'var(--t2)' }}>No songs yet</div>
                  <button
                    className="pl-tab on"
                    style={{ marginTop: 14, padding: '8px 18px', borderRadius: 20 }}
                    onClick={() => setTab('add')}
                  >
                    + Add Songs
                  </button>
                </div>
              )
              : <>
                  {songs.map((s, i) => {
                    const art = getAlbumArt(s.album_id);
                    const st = getArtistStyle(s.album_id);
                    const playing = currentTrack?.song_id === s.song_id && isPlaying;
                    return (
                      <div key={s.song_id} className={`pl-song-row${playing ? ' playing' : ''}`} onClick={() => { onPlay(s, songs); onClose(); }}>
                        <div className="pl-song-num">
                          {playing ? <svg width="11" height="11" viewBox="0 0 24 24" fill="var(--cyan)"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg> : i + 1}
                        </div>
                        <div style={{ width: 38, height: 38, borderRadius: 8, overflow: 'hidden', background: st.grad, flexShrink: 0 }}>
                          {art && <img src={art} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: 13, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: playing ? 'var(--cyan)' : 'var(--text)' }}>{s.song_title}</div>
                          <div style={{ fontSize: 11, color: 'var(--t2)', marginTop: 2 }}>{s.artist_name}</div>
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--t3)', flexShrink: 0 }}>{fmtDur(s.duration_seconds)}</div>
                        <button className={`pl-like-btn${likedIds.has(s.song_id) ? ' liked' : ''}`} title={likedIds.has(s.song_id) ? 'Unlike' : 'Like'} onClick={e => { e.stopPropagation(); onLike?.(s.song_id); }}>
                          <svg width="13" height="13" viewBox="0 0 24 24" fill={likedIds.has(s.song_id) ? 'var(--pink)' : 'none'} stroke={likedIds.has(s.song_id) ? 'var(--pink)' : 'currentColor'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
                        </button>
                        <button className="pl-remove-btn" title="Remove" onClick={e => { e.stopPropagation(); removeSong(s.song_id); }}>
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                        </button>
                      </div>
                    );
                  })}
                  {extTracks.map((t, i) => {
                    const playing = extTrack?.id === t.id && isPlaying;
                    const liked = likedExtIds.has(t.id);
                    return (
                      <div key={`ext-${t.id}`} className={`pl-song-row${playing ? ' playing' : ''}`} onClick={() => { onPlayExt(t); onClose(); }}>
                        <div className="pl-song-num">
                          {playing ? <svg width="11" height="11" viewBox="0 0 24 24" fill="var(--cyan)"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg> : songs.length + i + 1}
                        </div>
                        <div style={{ width: 38, height: 38, borderRadius: 8, overflow: 'hidden', flexShrink: 0 }}>
                          <img src={t.artwork} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: 13, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: playing ? 'var(--cyan)' : 'var(--text)' }}>{t.title}</div>
                          <div style={{ fontSize: 11, color: 'var(--t2)', marginTop: 2 }}>{t.artist}</div>
                        </div>
                        <div style={{ fontSize: 10, color: 'var(--cyan)', flexShrink: 0, border: '1px solid rgba(0,212,255,0.3)', borderRadius: 4, padding: '1px 5px' }}>iTunes</div>
                        <button className={`pl-like-btn${liked ? ' liked' : ''}`} title={liked ? 'Unlike' : 'Like'} onClick={e => { e.stopPropagation(); onLikeExt?.(t); }}>
                          <svg width="13" height="13" viewBox="0 0 24 24" fill={liked ? 'var(--pink)' : 'none'} stroke={liked ? 'var(--pink)' : 'currentColor'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
                        </button>
                        <button className="pl-remove-btn" title="Remove" onClick={e => { e.stopPropagation(); onRemoveExt?.(t); }}>
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                        </button>
                      </div>
                    );
                  })}
                </>
            }
          </div>
        )}

        {/* Add Songs tab */}
        {tab === 'add' && (
          <div className="pl-add-pane">
            <div className="pl-search-wrap">
              <svg className="pl-search-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--t3)" strokeWidth="2" strokeLinecap="round">
                <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
              </svg>
              <input
                autoFocus
                className="pl-search-input"
                placeholder="Search your library…"
                value={query}
                onChange={e => setQuery(e.target.value)}
              />
              {query && (
                <button
                  onClick={() => setQuery('')}
                  style={{ background: 'none', border: 'none', color: 'var(--t3)', cursor: 'pointer', fontSize: 16, lineHeight: 1, padding: '0 4px' }}
                >✕</button>
              )}
            </div>
            <div className="pl-song-list">
              {filtered.length === 0 && (
                <div className="empty-state" style={{ padding: '24px 0' }}>
                  <div style={{ fontSize: 13, color: 'var(--t2)' }}>No songs found</div>
                </div>
              )}
              {filtered.map(s => {
                const art = getAlbumArt(s.album_id);
                const st = getArtistStyle(s.album_id);
                const inPl = songIds.has(s.song_id);
                return (
                  <div key={s.song_id} className={`pl-song-row pl-add-row${inPl ? ' in-pl' : ''}`}>
                    <div style={{ width: 38, height: 38, borderRadius: 8, overflow: 'hidden', background: st.grad, flexShrink: 0 }}>
                      {art && <img src={art} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: inPl ? 'var(--t3)' : 'var(--text)' }}>{s.song_title}</div>
                      <div style={{ fontSize: 11, color: 'var(--t3)', marginTop: 2 }}>{s.artist_name} · {s.genre}</div>
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--t3)', flexShrink: 0, marginRight: 8 }}>{fmtDur(s.duration_seconds)}</div>
                    {inPl
                      ? (
                        <div className="pl-in-badge">
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--cyan)" strokeWidth="2.5" strokeLinecap="round">
                            <polyline points="20 6 9 17 4 12"/>
                          </svg>
                        </div>
                      )
                      : (
                        <button
                          className="pl-add-btn"
                          title="Add to playlist"
                          onClick={() => addSong(s.song_id)}
                        >
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
                          </svg>
                        </button>
                      )
                    }
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
