import React, { useState } from 'react';
import { getArtistStyle, fmtDur, PLAYLIST_STYLES } from '../lib/artistStyles';
import type { DatabaseEngine, Song } from '../lib/DatabaseEngine';

interface Props {
  db: DatabaseEngine;
  currentTrack: Song | null;
  isPlaying: boolean;
  onPlay: (song: Song) => void;
  onAddToPlaylist: (songId: number) => void;
}

export default function LibraryPage({ db, currentTrack, isPlaying, onPlay, onAddToPlaylist }: Props) {
  const [selectedPlId, setSelectedPlId] = useState<number | null>(null);
  const playlists = db.getPlaylists();
  const active = selectedPlId ? playlists.find(p => p.playlist_id === selectedPlId) : null;
  const songs = selectedPlId ? db.getPlaylistSongs(selectedPlId) : [];

  const removeSong = (pid: number, sid: number) => {
    const start = performance.now();
    db.playlist_songs = db.playlist_songs.filter(
      ps => !(ps.playlist_id === pid && ps.song_id === sid)
    );
    const pl = db.playlists.find(p => p.id === pid);
    const song = db.songs.find(s => s.id === sid);
    if (pl && song) {
      pl.song_count -= 1;
      pl.total_duration_seconds -= song.duration_seconds;
    }
    db.logSQL(
      `DELETE FROM playlist_songs WHERE playlist_id = ${pid} AND song_id = ${sid};`,
      performance.now() - start,
      'COMMIT',
      'Track removed. Trigger fn_playlist_song_removed fired.'
    );
    db.notify();
  };

  return (
    <div className="page">
      <div className="sec-title mb20">📚 Your Library</div>

      <div className="pl-grid">
        {playlists.map((p, i) => {
          const sty = PLAYLIST_STYLES[i % PLAYLIST_STYLES.length];
          return (
            <div
              key={p.playlist_id}
              className={`pl-card${selectedPlId === p.playlist_id ? ' on' : ''}`}
              onClick={() => setSelectedPlId(selectedPlId === p.playlist_id ? null : p.playlist_id)}
            >
              <div className="pl-art" style={{ background: sty.grad }}>
                <span>{sty.e}</span>
              </div>
              <div className="pl-info">
                <div className="pl-name">{p.playlist_name}</div>
                <div className="pl-meta">{p.song_count} songs · {p.formatted_duration} · {p.owner_name}</div>
                <div style={{ fontSize: '10px', color: 'var(--t3)', marginTop: '3px' }}>{p.playlist_description}</div>
              </div>
            </div>
          );
        })}
      </div>

      {active ? (
        <>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
            <div className="sec-title" style={{ marginBottom: 0 }}>
              Songs in "{active.playlist_name}" <span className="bdg b-c">{active.song_count}</span>
            </div>
            <button className="btn-gl" onClick={() => setSelectedPlId(null)}>✕ Close</button>
          </div>
          <div className="gc" style={{ padding: '8px' }}>
            {songs.length === 0 ? (
              <div className="empty-state">
                <div className="ei">📭</div>
                <div className="em">Playlist is empty</div>
                <div className="es">Use + buttons on songs to add tracks here</div>
              </div>
            ) : (
              <div className="song-list">
                {songs.map((s, i) => {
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
                        className="add-btn rm"
                        onClick={e => { e.stopPropagation(); removeSong(selectedPlId!, s.song_id); }}
                        title="Remove"
                      >✕</button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="empty-state">
          <div className="ei">👆</div>
          <div className="em">Click a playlist to view its songs</div>
        </div>
      )}
    </div>
  );
}
