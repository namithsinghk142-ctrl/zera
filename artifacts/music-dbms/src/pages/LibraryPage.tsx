import React, { useState } from 'react';
import { getAlbumArt, getArtistStyle, fmtDur, PLAYLIST_STYLES } from '../lib/artistStyles';
import type { DatabaseEngine, Song } from '../lib/DatabaseEngine';

interface Props {
  db: DatabaseEngine;
  currentTrack: Song | null;
  isPlaying: boolean;
  onPlay: (song: Song) => void;
  onAddToPlaylist: (songId: number) => void;
}

function MiniArt({ albumId }: { albumId: number }) {
  const art = getAlbumArt(albumId);
  const st = getArtistStyle(albumId);
  return (
    <div style={{ width: 40, height: 40, borderRadius: 9, overflow: 'hidden', background: st.grad, flexShrink: 0 }}>
      {art && <img src={art} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} loading="lazy" />}
    </div>
  );
}

type Panel = 'songs' | 'add';

export default function LibraryPage({ db, currentTrack, isPlaying, onPlay }: Props) {
  const [selectedPlId, setSelectedPlId] = useState<number | null>(null);
  const [panel, setPanel] = useState<Panel>('songs');

  const playlists = db.getPlaylists();
  const allSongs = db.getSongs();
  const active = selectedPlId ? playlists.find(p => p.playlist_id === selectedPlId) : null;
  const playlistSongs = selectedPlId ? db.getPlaylistSongs(selectedPlId) : [];
  const plSongIds = new Set(playlistSongs.map(s => s.song_id));
  const addableSongs = allSongs.filter(s => !plSongIds.has(s.song_id));

  const selectPlaylist = (pid: number) => {
    setSelectedPlId(pid === selectedPlId ? null : pid);
    setPanel('songs');
  };

  const removeSong = (pid: number, sid: number) => {
    const start = performance.now();
    db.playlist_songs = db.playlist_songs.filter(ps => !(ps.playlist_id === pid && ps.song_id === sid));
    const pl = db.playlists.find(p => p.id === pid);
    const song = db.songs.find(s => s.id === sid);
    if (pl && song) { pl.song_count -= 1; pl.total_duration_seconds -= song.duration_seconds; }
    db.logSQL(`DELETE FROM playlist_songs WHERE playlist_id = ${pid} AND song_id = ${sid};`, performance.now() - start, 'COMMIT', 'Track removed from playlist.');
    db.notify();
  };

  const addSong = (pid: number, sid: number) => {
    const res = db.addSongSafely(pid, sid);
    if (res.status === 'REJECTED') alert('⚠️ ' + res.message);
    db.notify();
  };

  return (
    <div className="page">
      {/* Playlist grid */}
      <div className="sec-title mb12">Your Playlists</div>
      <div className="pl-grid mb20">
        {playlists.map((p, i) => {
          const sty = PLAYLIST_STYLES[i % PLAYLIST_STYLES.length];
          const isOn = selectedPlId === p.playlist_id;
          return (
            <div key={p.playlist_id} className={`pl-card${isOn ? ' on' : ''}`} onClick={() => selectPlaylist(p.playlist_id)}>
              <div className="pl-art" style={{ background: sty.grad, position: 'relative' }}>
                {/* Mini album art collage */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2, width: 70, height: 70, borderRadius: 8, overflow: 'hidden', opacity: 0.85 }}>
                  {db.getPlaylistSongs(p.playlist_id).slice(0, 4).map(s => {
                    const art = getAlbumArt(s.album_id);
                    const st = getArtistStyle(s.album_id);
                    return (
                      <div key={s.song_id} style={{ background: st.grad, overflow: 'hidden' }}>
                        {art && <img src={art} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} loading="lazy" />}
                      </div>
                    );
                  })}
                  {db.getPlaylistSongs(p.playlist_id).length === 0 && (
                    <div style={{ gridColumn: '1/-1', gridRow: '1/-1', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5"><circle cx="9" cy="18" r="3"/><circle cx="20" cy="15" r="3"/><polyline points="12 18 12 2 23 5 23 15"/></svg>
                    </div>
                  )}
                </div>
              </div>
              <div className="pl-info">
                <div className="pl-name">{p.playlist_name}</div>
                <div className="pl-meta">{p.song_count} songs · {p.formatted_duration}</div>
                <div style={{ fontSize: '10px', color: 'var(--t3)', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.playlist_description}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Detail panel */}
      {active && (
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
            <div style={{ flex: 1, fontWeight: 700, fontSize: 15 }}>{active.playlist_name}</div>
            <button
              className={`btn-gl${panel === 'songs' ? ' on' : ''}`}
              onClick={() => setPanel('songs')}
            >Tracks {active.song_count}</button>
            <button
              className={`btn-gl${panel === 'add' ? ' on' : ''}`}
              onClick={() => setPanel('add')}
            >
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ marginRight: 5 }}><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              Add Songs
            </button>
            <button className="reset-btn" onClick={() => setSelectedPlId(null)}>✕</button>
          </div>

          {panel === 'songs' && (
            <div className="gc" style={{ padding: '6px' }}>
              {playlistSongs.length === 0 ? (
                <div className="empty-state" style={{ padding: '32px 20px' }}>
                  <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="var(--t3)" strokeWidth="1.2" style={{ marginBottom: 12 }}><circle cx="9" cy="18" r="3"/><circle cx="20" cy="15" r="3"/><polyline points="12 18 12 2 23 5 23 15"/></svg>
                  <div className="em">No songs yet</div>
                  <div className="es">Tap "Add Songs" to build this playlist</div>
                </div>
              ) : (
                <div className="song-list">
                  {playlistSongs.map((s, i) => {
                    const playing = currentTrack?.song_id === s.song_id && isPlaying;
                    return (
                      <div key={s.song_id} className={`sr${playing ? ' playing' : ''}`} onClick={() => onPlay(s)}>
                        <div className="sr-num">{playing
                          ? <svg width="12" height="12" viewBox="0 0 24 24" fill="var(--cyan)"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>
                          : i + 1}
                        </div>
                        <MiniArt albumId={s.album_id} />
                        <div className="sr-info">
                          <div className="sr-title">{s.song_title}</div>
                          <div className="sr-artist">{s.artist_name}</div>
                        </div>
                        <div className="sr-genre">{s.genre}</div>
                        <div className="sr-dur">{fmtDur(s.duration_seconds)}</div>
                        <button className="add-btn rm" title="Remove" onClick={e => { e.stopPropagation(); removeSong(selectedPlId!, s.song_id); }}>
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {panel === 'add' && (
            <div className="gc" style={{ padding: '6px' }}>
              {addableSongs.length === 0 ? (
                <div className="empty-state" style={{ padding: '32px 20px' }}>
                  <div className="em">All songs are already in this playlist</div>
                </div>
              ) : (
                <div className="song-list">
                  {addableSongs.map(s => (
                    <div key={s.song_id} className="sr" onClick={() => { addSong(selectedPlId!, s.song_id); }}>
                      <MiniArt albumId={s.album_id} />
                      <div className="sr-info">
                        <div className="sr-title">{s.song_title}</div>
                        <div className="sr-artist">{s.artist_name}</div>
                      </div>
                      <div className="sr-genre">{s.genre}</div>
                      <div className="sr-dur">{fmtDur(s.duration_seconds)}</div>
                      <button className="add-btn" title="Add to playlist" onClick={e => { e.stopPropagation(); addSong(selectedPlId!, s.song_id); }}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
