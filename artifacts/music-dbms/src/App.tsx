import { useState, useEffect, useRef, useCallback } from 'react';
import { db } from './lib/DatabaseEngine';
import type { Song } from './lib/DatabaseEngine';
import { getArtistStyle, fmtDur } from './lib/artistStyles';
import HomePage from './pages/HomePage';
import SearchPage from './pages/SearchPage';
import LibraryPage from './pages/LibraryPage';
import LabPage from './pages/LabPage';
import SQLPage from './pages/SQLPage';

type Page = 'home' | 'search' | 'library' | 'lab' | 'sql';

const NAV = [
  { id: 'home' as Page, ic: '🏠', lbl: 'Home' },
  { id: 'search' as Page, ic: '🔍', lbl: 'Search' },
  { id: 'library' as Page, ic: '📚', lbl: 'Library' },
  { id: 'lab' as Page, ic: '🧪', lbl: 'Lab' },
  { id: 'sql' as Page, ic: '💻', lbl: 'SQL' },
];

interface Popup {
  songId: number;
}

export default function App() {
  const [page, setPage] = useState<Page>('home');
  const [currentTrack, setCurrentTrack] = useState<Song | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [popup, setPopup] = useState<Popup | null>(null);
  const [, forceUpdate] = useState(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const progressRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Keep audio in sync
  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'auto';
    audio.crossOrigin = 'anonymous';
    audioRef.current = audio;

    audio.addEventListener('ended', () => {
      // Auto-skip to next track
      setCurrentTrack(prev => {
        if (!prev) return prev;
        const tracks = db.getSongs();
        const idx = tracks.findIndex(t => t.song_id === prev.song_id);
        const next = tracks[(idx + 1) % tracks.length];
        if (next) {
          audio.src = next.audio_url;
          audio.play().catch(() => {});
          db.playSong(next.song_id);
        }
        return next ?? prev;
      });
    });

    return () => {
      audio.pause();
      audio.src = '';
    };
  }, []);

  // Progress ticker
  useEffect(() => {
    if (isPlaying) {
      progressRef.current = setInterval(() => {
        const audio = audioRef.current;
        if (audio && audio.duration) {
          setProgress((audio.currentTime / audio.duration) * 100);
        }
      }, 500);
    } else {
      if (progressRef.current) clearInterval(progressRef.current);
    }
    return () => { if (progressRef.current) clearInterval(progressRef.current); };
  }, [isPlaying]);

  // Subscribe to db changes
  useEffect(() => {
    return db.subscribe(() => forceUpdate(n => n + 1));
  }, []);

  const handlePlay = useCallback((song: Song) => {
    const audio = audioRef.current!;
    setCurrentTrack(song);
    setIsPlaying(true);
    setProgress(0);
    audio.src = song.audio_url;
    audio.play().catch(() => {
      // If browser blocks autoplay or URL fails, still show as "playing"
    });
    db.playSong(song.song_id);
  }, []);

  const handleTogglePlay = useCallback(() => {
    const audio = audioRef.current!;
    if (!currentTrack) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      audio.play().catch(() => {});
      setIsPlaying(true);
    }
  }, [isPlaying, currentTrack]);

  const handleSkip = useCallback((dir: 1 | -1) => {
    if (!currentTrack) return;
    const tracks = db.getSongs();
    const idx = tracks.findIndex(t => t.song_id === currentTrack.song_id);
    const next = tracks[(idx + dir + tracks.length) % tracks.length];
    if (next) handlePlay(next);
  }, [currentTrack, handlePlay]);

  const handleAddToPlaylist = useCallback((songId: number) => {
    setPopup({ songId });
  }, []);

  const handleConfirmAdd = (playlistId: number) => {
    if (!popup) return;
    const res = db.addSongSafely(playlistId, popup.songId);
    setPopup(null);
    if (res.status === 'REJECTED') alert('⚠️ RDBMS Blocked:\n' + res.message);
  };

  const playlists = db.getPlaylists();
  const ct = currentTrack;
  const st = ct ? getArtistStyle(ct.album_id) : null;

  return (
    <div style={{ position: 'relative', height: '100vh', width: '100vw', overflow: 'hidden' }}>
      <div className="amb" />

      {/* TOP BAR */}
      <header className="topbar">
        <div className="logo">
          <span className="logo-glyph">⚡</span>
          <span className="logo-text">SONICBASE</span>
        </div>
        <div className="topbar-r">
          <span className="db-badge">● CONNECTED</span>
          <button className="reset-btn" onClick={() => {
            if (!confirm('Reset the entire database to initial state?')) return;
            db.reset();
            setCurrentTrack(null);
            setIsPlaying(false);
            setProgress(0);
            const audio = audioRef.current!;
            audio.pause();
            audio.src = '';
          }}>↺ Reset DB</button>
        </div>
      </header>

      {/* CONTENT AREA */}
      <main className={`content${ct ? ' with-player' : ''}`}>
        {page === 'home' && <HomePage db={db} currentTrack={ct} isPlaying={isPlaying} onPlay={handlePlay} onAddToPlaylist={handleAddToPlaylist} />}
        {page === 'search' && <SearchPage db={db} currentTrack={ct} isPlaying={isPlaying} onPlay={handlePlay} onAddToPlaylist={handleAddToPlaylist} />}
        {page === 'library' && <LibraryPage db={db} currentTrack={ct} isPlaying={isPlaying} onPlay={handlePlay} onAddToPlaylist={handleAddToPlaylist} />}
        {page === 'lab' && <LabPage db={db} />}
        {page === 'sql' && <SQLPage db={db} />}
      </main>

      {/* MINI PLAYER */}
      <div className={`mini-player${ct ? ' show' : ''}`} style={{ position: 'relative' }}>
        {/* Progress bar at top */}
        <div className="mp-progress" onClick={e => {
          const rect = (e.target as HTMLElement).getBoundingClientRect();
          const ratio = (e.clientX - rect.left) / rect.width;
          const audio = audioRef.current!;
          if (audio.duration) {
            audio.currentTime = ratio * audio.duration;
            setProgress(ratio * 100);
          }
        }}>
          <div className="mp-progress-fill" style={{ width: `${progress}%` }} />
        </div>

        <div className="mp-art" style={{ background: st?.grad ?? '#111' }}>
          {st?.e ?? '🎵'}
        </div>
        <div className="mp-info">
          <div className="mp-title">{ct?.song_title ?? '—'}</div>
          <div className="mp-artist">{ct?.artist_name ?? ''}</div>
        </div>
        <div style={{ fontSize: '11px', color: 'var(--t3)', flexShrink: 0 }}>
          {ct ? fmtDur(ct.duration_seconds) : ''}
        </div>
        <div className={`mp-wave${isPlaying ? ' on' : ''}`}>
          <div className="wb"/><div className="wb"/><div className="wb"/>
          <div className="wb"/><div className="wb"/><div className="wb"/>
        </div>
        <button className="mp-skip" onClick={() => handleSkip(-1)}>⏮</button>
        <button className="mp-btn" onClick={handleTogglePlay}>
          {isPlaying ? '⏸' : '▶'}
        </button>
        <button className="mp-skip" onClick={() => handleSkip(1)}>⏭</button>
      </div>

      {/* BOTTOM NAV */}
      <nav className="bottom-nav">
        {NAV.map(n => (
          <button
            key={n.id}
            className={`nav-btn${page === n.id ? ' on' : ''}`}
            onClick={() => setPage(n.id)}
          >
            <span className="nav-ic">{n.ic}</span>
            <span className="nav-lbl">{n.lbl}</span>
          </button>
        ))}
      </nav>

      {/* ADD TO PLAYLIST POPUP */}
      {popup && (
        <div className="popup-overlay" onClick={e => { if (e.target === e.currentTarget) setPopup(null); }}>
          <div className="popup-box">
            <div className="popup-ttl">➕ Add to Playlist</div>
            {playlists.map(p => (
              <button key={p.playlist_id} className="pp-btn" onClick={() => handleConfirmAdd(p.playlist_id)}>
                📁 <span>{p.playlist_name}</span>
                <span style={{ marginLeft: 'auto', fontSize: '10px', color: 'var(--t3)' }}>{p.song_count} songs</span>
              </button>
            ))}
            <button className="pp-cancel" onClick={() => setPopup(null)}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}
