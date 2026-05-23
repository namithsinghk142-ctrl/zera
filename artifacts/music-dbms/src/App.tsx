import { useState, useEffect, useRef, useCallback } from 'react';
import { db } from './lib/DatabaseEngine';
import type { Song } from './lib/DatabaseEngine';
import { getArtistStyle, getAlbumArt, fmtDur } from './lib/artistStyles';
import HomePage from './pages/HomePage';
import SearchPage from './pages/SearchPage';
import LibraryPage from './pages/LibraryPage';

type Page = 'home' | 'search' | 'library';

function IconHome({ active }: { active: boolean }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={active ? 'var(--cyan)' : 'var(--t3)'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={active ? { filter: 'drop-shadow(0 0 6px var(--cyan))' } : {}}>
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
      <polyline points="9 22 9 12 15 12 15 22"/>
    </svg>
  );
}
function IconSearch({ active }: { active: boolean }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={active ? 'var(--cyan)' : 'var(--t3)'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={active ? { filter: 'drop-shadow(0 0 6px var(--cyan))' } : {}}>
      <circle cx="11" cy="11" r="8"/>
      <line x1="21" y1="21" x2="16.65" y2="16.65"/>
    </svg>
  );
}
function IconLibrary({ active }: { active: boolean }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={active ? 'var(--cyan)' : 'var(--t3)'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={active ? { filter: 'drop-shadow(0 0 6px var(--cyan))' } : {}}>
      <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/>
      <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>
    </svg>
  );
}

const NAV = [
  { id: 'home' as Page, lbl: 'Home', Icon: IconHome },
  { id: 'search' as Page, lbl: 'Search', Icon: IconSearch },
  { id: 'library' as Page, lbl: 'Library', Icon: IconLibrary },
];

interface Popup { songId: number }

export default function App() {
  const [page, setPage] = useState<Page>('home');
  const [currentTrack, setCurrentTrack] = useState<Song | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [popup, setPopup] = useState<Popup | null>(null);
  const [, forceUpdate] = useState(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const progressRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'none';
    audioRef.current = audio;
    audio.addEventListener('ended', () => {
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
    return () => { audio.pause(); audio.src = ''; };
  }, []);

  useEffect(() => {
    if (isPlaying) {
      progressRef.current = setInterval(() => {
        const audio = audioRef.current;
        if (audio && audio.duration) setProgress((audio.currentTime / audio.duration) * 100);
      }, 500);
    } else {
      if (progressRef.current) clearInterval(progressRef.current);
    }
    return () => { if (progressRef.current) clearInterval(progressRef.current); };
  }, [isPlaying]);

  useEffect(() => db.subscribe(() => forceUpdate(n => n + 1)), []);

  const handlePlay = useCallback((song: Song) => {
    const audio = audioRef.current!;
    setCurrentTrack(song);
    setIsPlaying(true);
    setProgress(0);
    audio.src = song.audio_url;
    audio.volume = 1.0;
    audio.play().catch(() => {});
    db.playSong(song.song_id);
  }, []);

  const handleTogglePlay = useCallback(() => {
    const audio = audioRef.current!;
    if (!currentTrack) return;
    if (isPlaying) { audio.pause(); setIsPlaying(false); }
    else { audio.play().catch(() => {}); setIsPlaying(true); }
  }, [isPlaying, currentTrack]);

  const handleSkip = useCallback((dir: 1 | -1) => {
    if (!currentTrack) return;
    const tracks = db.getSongs();
    const idx = tracks.findIndex(t => t.song_id === currentTrack.song_id);
    const next = tracks[(idx + dir + tracks.length) % tracks.length];
    if (next) handlePlay(next);
  }, [currentTrack, handlePlay]);

  const handleAddToPlaylist = useCallback((songId: number) => setPopup({ songId }), []);

  const handleConfirmAdd = (playlistId: number) => {
    if (!popup) return;
    const res = db.addSongSafely(playlistId, popup.songId);
    setPopup(null);
    if (res.status === 'REJECTED') alert('⚠️ ' + res.message);
  };

  const playlists = db.getPlaylists();
  const ct = currentTrack;
  const art = ct ? getAlbumArt(ct.album_id) : null;
  const st = ct ? getArtistStyle(ct.album_id) : null;

  return (
    <div style={{ position: 'relative', height: '100vh', width: '100vw', overflow: 'hidden' }}>
      <div className="amb" />

      {/* TOP BAR */}
      <header className="topbar">
        <div className="logo">
          <svg width="26" height="26" viewBox="0 0 32 32" fill="none">
            <circle cx="16" cy="16" r="14" stroke="url(#zg)" strokeWidth="2.5"/>
            <path d="M10 20L16 8l6 12" stroke="url(#zg)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
            <circle cx="16" cy="20" r="2.5" fill="url(#zg)"/>
            <defs>
              <linearGradient id="zg" x1="4" y1="4" x2="28" y2="28" gradientUnits="userSpaceOnUse">
                <stop stopColor="#00f0ff"/><stop offset="1" stopColor="#7000ff"/>
              </linearGradient>
            </defs>
          </svg>
          <span className="logo-text">ZERA</span>
        </div>
        <div className="topbar-r">
          <span className="db-badge">● LIVE</span>
          <button className="reset-btn" onClick={() => {
            if (!confirm('Reset database to initial state?')) return;
            db.reset(); setCurrentTrack(null); setIsPlaying(false); setProgress(0);
            const a = audioRef.current!; a.pause(); a.src = '';
          }}>↺ Reset</button>
        </div>
      </header>

      {/* PAGE */}
      <main className={`content${ct ? ' with-player' : ''}`}>
        {page === 'home'    && <HomePage    db={db} currentTrack={ct} isPlaying={isPlaying} onPlay={handlePlay} onAddToPlaylist={handleAddToPlaylist} />}
        {page === 'search'  && <SearchPage  db={db} currentTrack={ct} isPlaying={isPlaying} onPlay={handlePlay} onAddToPlaylist={handleAddToPlaylist} />}
        {page === 'library' && <LibraryPage db={db} currentTrack={ct} isPlaying={isPlaying} onPlay={handlePlay} onAddToPlaylist={handleAddToPlaylist} />}
      </main>

      {/* MINI PLAYER */}
      <div className={`mini-player${ct ? ' show' : ''}`}>
        <div className="mp-progress" onClick={e => {
          const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
          const ratio = (e.clientX - rect.left) / rect.width;
          const audio = audioRef.current!;
          if (audio.duration) { audio.currentTime = ratio * audio.duration; setProgress(ratio * 100); }
        }}>
          <div className="mp-progress-fill" style={{ width: `${progress}%` }} />
        </div>
        <div className="mp-art" style={{ background: art ? 'transparent' : (st?.grad ?? '#111'), overflow: 'hidden' }}>
          {art
            ? <img src={art} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            : '🎵'}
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
        <button className="mp-skip" onClick={() => handleSkip(-1)}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><polygon points="19 20 9 12 19 4 19 20"/><line x1="5" y1="19" x2="5" y2="5" stroke="currentColor" strokeWidth="2"/></svg>
        </button>
        <button className="mp-btn" onClick={handleTogglePlay}>
          {isPlaying
            ? <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>
            : <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>}
        </button>
        <button className="mp-skip" onClick={() => handleSkip(1)}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 4 15 12 5 20 5 4"/><line x1="19" y1="5" x2="19" y2="19" stroke="currentColor" strokeWidth="2"/></svg>
        </button>
      </div>

      {/* BOTTOM NAV */}
      <nav className="bottom-nav">
        {NAV.map(({ id, lbl, Icon }) => (
          <button key={id} className={`nav-btn${page === id ? ' on' : ''}`} onClick={() => setPage(id)}>
            <Icon active={page === id} />
            <span className="nav-lbl">{lbl}</span>
          </button>
        ))}
      </nav>

      {/* ADD TO PLAYLIST POPUP */}
      {popup && (
        <div className="popup-overlay" onClick={e => { if (e.target === e.currentTarget) setPopup(null); }}>
          <div className="popup-box">
            <div className="popup-ttl">Add to Playlist</div>
            {playlists.map((p, i) => (
              <button key={p.playlist_id} className="pp-btn" onClick={() => handleConfirmAdd(p.playlist_id)}>
                <div style={{ width: 36, height: 36, borderRadius: 8, background: ['linear-gradient(135deg,#7000ff,#00f0ff)', 'linear-gradient(135deg,#ff6b9d,#ffb800)', 'linear-gradient(135deg,#00f0ff,#00ff66)', 'linear-gradient(135deg,#ff0055,#ffb800)'][i % 4], flexShrink: 0 }} />
                <div style={{ flex: 1, textAlign: 'left' }}>
                  <div style={{ fontSize: 13, fontWeight: 700 }}>{p.playlist_name}</div>
                  <div style={{ fontSize: 11, color: 'var(--t2)', marginTop: 1 }}>{p.song_count} songs</div>
                </div>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--cyan)" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              </button>
            ))}
            <button className="pp-cancel" onClick={() => setPopup(null)}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}
