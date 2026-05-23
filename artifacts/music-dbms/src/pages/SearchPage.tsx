import React, { useState } from 'react';
import { getArtistStyle, fmtDur } from '../lib/artistStyles';
import type { DatabaseEngine, Song } from '../lib/DatabaseEngine';

const GENRES = ['All', 'Synthwave', 'Lo-Fi Chill', 'Disco/Funk', 'Pop/R&B', 'Orchestral', 'Ambient', 'Synthpop'];

interface Props {
  db: DatabaseEngine;
  currentTrack: Song | null;
  isPlaying: boolean;
  onPlay: (song: Song) => void;
  onAddToPlaylist: (songId: number) => void;
}

export default function SearchPage({ db, currentTrack, isPlaying, onPlay, onAddToPlaylist }: Props) {
  const [query, setQuery] = useState('');
  const [genre, setGenre] = useState('All');

  let tracks = db.getSongs();
  if (query.trim()) {
    const q = query.toLowerCase();
    tracks = tracks.filter(s =>
      s.song_title.toLowerCase().includes(q) ||
      s.artist_name.toLowerCase().includes(q) ||
      s.genre.toLowerCase().includes(q)
    );
  }
  if (genre !== 'All') tracks = tracks.filter(s => s.genre === genre);

  return (
    <div className="page">
      <div className="sec-title mb20">🔍 Search Your Library</div>

      <div className="search-wrap">
        <span className="s-icon">🔍</span>
        <input
          type="text"
          className="search-input-big"
          placeholder="Search songs, artists, genres..."
          value={query}
          onChange={e => setQuery(e.target.value)}
          autoFocus
        />
      </div>

      <div className="chips">
        {GENRES.map(g => (
          <button key={g} className={`chip${genre === g ? ' on' : ''}`} onClick={() => setGenre(g)}>
            {g}
          </button>
        ))}
      </div>

      <div className="sec-title">{tracks.length} result{tracks.length !== 1 ? 's' : ''}</div>

      {tracks.length === 0 ? (
        <div className="empty-state">
          <div className="ei">🔭</div>
          <div className="em">No tracks found</div>
          <div className="es">Try a different keyword or genre</div>
        </div>
      ) : (
        <>
          <div className="mb20">
            <div className="recs-row">
              {tracks.slice(0, 6).map(s => {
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
                    <div className="rec-meta">{s.artist_name}</div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="gc" style={{ padding: '8px' }}>
            <div className="song-list">
              {tracks.map((s, i) => {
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
                    >+</button>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
