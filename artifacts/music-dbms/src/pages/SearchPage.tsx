import React, { useState } from 'react';
import { getAlbumArt, getArtistStyle, fmtDur } from '../lib/artistStyles';
import type { DatabaseEngine, Song } from '../lib/DatabaseEngine';

const GENRES = ['All', 'Synthwave', 'Lo-Fi Chill', 'Disco/Funk', 'Pop/R&B', 'Orchestral', 'Ambient', 'Synthpop'];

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
    <div style={{ width: 44, height: 44, borderRadius: 10, overflow: 'hidden', background: st.grad, flexShrink: 0 }}>
      {art && <img src={art} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} loading="lazy" />}
    </div>
  );
}

function CardArt({ albumId }: { albumId: number }) {
  const art = getAlbumArt(albumId);
  const st = getArtistStyle(albumId);
  return (
    <div style={{ width: 146, height: 146, borderRadius: 16, overflow: 'hidden', background: st.grad }}>
      {art && <img src={art} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} loading="lazy" />}
    </div>
  );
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
      <div className="search-wrap">
        <svg className="s-icon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="var(--t3)" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input
          type="text"
          className="search-input-big"
          placeholder="Search songs, artists, genres…"
          value={query}
          onChange={e => setQuery(e.target.value)}
          autoFocus
        />
      </div>

      <div className="chips">
        {GENRES.map(g => (
          <button key={g} className={`chip${genre === g ? ' on' : ''}`} onClick={() => setGenre(g)}>{g}</button>
        ))}
      </div>

      {tracks.length === 0 ? (
        <div className="empty-state">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--t3)" strokeWidth="1.2" style={{ marginBottom: 14 }}><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <div className="em">No results found</div>
          <div className="es">Try a different keyword or genre</div>
        </div>
      ) : (
        <>
          <div className="recs-row mb20">
            {tracks.slice(0, 6).map(s => {
              const st = getArtistStyle(s.album_id);
              return (
                <div key={s.song_id} className="rec-card" onClick={() => onPlay(s)}>
                  <div className="rec-art" style={{ boxShadow: `0 4px 20px ${st.glow}` }}>
                    <CardArt albumId={s.album_id} />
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
          <div className="sec-title mb12">{tracks.length} track{tracks.length !== 1 ? 's' : ''}</div>
          <div className="gc" style={{ padding: '6px' }}>
            <div className="song-list">
              {tracks.map((s, i) => {
                const playing = currentTrack?.song_id === s.song_id && isPlaying;
                return (
                  <div key={s.song_id} className={`sr${playing ? ' playing' : ''}`} onClick={() => onPlay(s)}>
                    <div className="sr-num">{playing
                      ? <svg width="12" height="12" viewBox="0 0 24 24" fill="var(--cyan)"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>
                      : i + 1}</div>
                    <MiniArt albumId={s.album_id} />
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
        </>
      )}
    </div>
  );
}
