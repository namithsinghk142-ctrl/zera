import { useState, useEffect, useRef, useCallback } from 'react';
import { db } from './lib/DatabaseEngine';
import type { Song } from './lib/DatabaseEngine';
import { getArtistStyle, getAlbumArt, fmtDur, PLAYLIST_STYLES } from './lib/artistStyles';
import HomePage from './pages/HomePage';
import SearchPage from './pages/SearchPage';
import ExplorePage from './pages/ExplorePage';
import LibraryPage from './pages/LibraryPage';

type Page = 'home' | 'search' | 'add' | 'explore';

/* ── SVG Icons ── */
function IcHome({ on }: { on: boolean }) {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={on ? 'var(--cyan)' : 'var(--t3)'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={on ? { filter: 'drop-shadow(0 0 5px var(--cyan))' } : {}}><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>;
}
function IcSearch({ on }: { on: boolean }) {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={on ? 'var(--cyan)' : 'var(--t3)'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={on ? { filter: 'drop-shadow(0 0 5px var(--cyan))' } : {}}><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>;
}
function IcExplore({ on }: { on: boolean }) {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={on ? 'var(--cyan)' : 'var(--t3)'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={on ? { filter: 'drop-shadow(0 0 5px var(--cyan))' } : {}}><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>;
}

const NAV = [
  { id: 'home'    as Page, lbl: 'Home',    Icon: IcHome },
  { id: 'search'  as Page, lbl: 'Search',  Icon: IcSearch },
  { id: 'explore' as Page, lbl: 'Explore', Icon: IcExplore },
];

export interface ExternalTrack {
  id: number;
  title: string;
  artist: string;
  album: string;
  artwork: string;
  preview_url: string | null;
  duration_ms: number;
  genre: string;
}

export default function App() {
  const [page, setPage]             = useState<Page>('home');
  const [currentTrack, setCurrentTrack] = useState<Song | null>(null);
  const [extTrack, setExtTrack]     = useState<ExternalTrack | null>(null);
  const [isPlaying, setIsPlaying]   = useState(false);
  const [progress, setProgress]     = useState(0);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [addModal, setAddModal]     = useState(false);
  const [newPlName, setNewPlName]   = useState('');
  const [, forceUpdate]             = useState(0);

  const audioRef    = useRef<HTMLAudioElement | null>(null);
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
        if (next) { audio.src = next.audio_url; audio.play().catch(() => {}); db.playSong(next.song_id); }
        return next ?? prev;
      });
    });
    return () => { audio.pause(); audio.src = ''; };
  }, []);

  useEffect(() => {
    if (isPlaying) {
      progressRef.current = setInterval(() => {
        const a = audioRef.current;
        if (a?.duration) setProgress((a.currentTime / a.duration) * 100);
      }, 400);
    } else { if (progressRef.current) clearInterval(progressRef.current); }
    return () => { if (progressRef.current) clearInterval(progressRef.current); };
  }, [isPlaying]);

  useEffect(() => db.subscribe(() => forceUpdate(n => n + 1)), []);

  const handlePlay = useCallback((song: Song) => {
    const audio = audioRef.current!;
    setCurrentTrack(song); setExtTrack(null);
    setIsPlaying(true); setProgress(0);
    audio.src = song.audio_url; audio.volume = 1.0;
    audio.play().catch(() => {});
    db.playSong(song.song_id);
  }, []);

  const handlePlayExt = useCallback((t: ExternalTrack) => {
    if (!t.preview_url) return;
    const audio = audioRef.current!;
    setExtTrack(t); setCurrentTrack(null);
    setIsPlaying(true); setProgress(0);
    audio.src = t.preview_url; audio.volume = 1.0;
    audio.play().catch(() => {});
  }, []);

  const handleToggle = useCallback(() => {
    const audio = audioRef.current!;
    if (!(currentTrack || extTrack)) return;
    if (isPlaying) { audio.pause(); setIsPlaying(false); }
    else           { audio.play().catch(() => {}); setIsPlaying(true); }
  }, [isPlaying, currentTrack, extTrack]);

  const handleSkip = useCallback((dir: 1 | -1) => {
    if (!currentTrack) return;
    const tracks = db.getSongs();
    const idx = tracks.findIndex(t => t.song_id === currentTrack.song_id);
    handlePlay(tracks[(idx + dir + tracks.length) % tracks.length]);
  }, [currentTrack, handlePlay]);

  const handleAddToPlaylist = useCallback((songId: number) => {
    const playlists = db.getPlaylists();
    if (playlists.length === 0) { alert('Create a playlist first.'); return; }
    const name = prompt('Add to which playlist?\n' + playlists.map((p,i) => `${i+1}. ${p.playlist_name}`).join('\n') + '\n\nEnter number:');
    if (!name) return;
    const idx = parseInt(name) - 1;
    if (idx >= 0 && idx < playlists.length) {
      const r = db.addSongSafely(playlists[idx].playlist_id, songId);
      if (r.status === 'REJECTED') alert('⚠️ ' + r.message);
    }
  }, []);

  const createPlaylist = () => {
    const n = newPlName.trim();
    if (!n) return;
    db.createPlaylist(n);
    setNewPlName(''); setAddModal(false);
  };

  /* current display info */
  const displayTitle  = extTrack ? extTrack.title  : (currentTrack?.song_title ?? '—');
  const displayArtist = extTrack ? extTrack.artist  : (currentTrack?.artist_name ?? '');
  const displayArt    = extTrack ? extTrack.artwork : (currentTrack ? getAlbumArt(currentTrack.album_id) : null);
  const displayGrad   = currentTrack ? getArtistStyle(currentTrack.album_id).grad : 'linear-gradient(135deg,#1a1b2e,#0c0d18)';
  const hasTrack      = !!(currentTrack || extTrack);

  return (
    <div style={{ position: 'relative', height: '100vh', overflow: 'hidden' }}>
      <div className="amb" />

      {/* ── SIDEBAR OVERLAY ── */}
      {sidebarOpen && <div className="sb-overlay" onClick={() => setSidebarOpen(false)} />}
      <aside className={`sidebar${sidebarOpen ? ' open' : ''}`}>
        <div className="sb-head">
          <div className="sb-avatar">Z</div>
          <div>
            <div className="sb-uname">zera_user</div>
            <div className="sb-plan">Free Plan · <span style={{ color: 'var(--cyan)' }}>Upgrade</span></div>
          </div>
          <button className="icon-btn" onClick={() => setSidebarOpen(false)}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--t2)" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>

        <div className="sb-section">
          <div className="sb-label">Your Playlists</div>
          {db.getPlaylists().map((p, i) => (
            <button key={p.playlist_id} className="sb-item" onClick={() => { setSidebarOpen(false); setPage('home'); }}>
              <div style={{ width: 34, height: 34, borderRadius: 8, background: PLAYLIST_STYLES[i % 4].grad, flexShrink: 0 }} />
              <div style={{ flex: 1, textAlign: 'left', minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.playlist_name}</div>
                <div style={{ fontSize: 11, color: 'var(--t2)' }}>{p.song_count} songs</div>
              </div>
            </button>
          ))}
          <button className="sb-add-pl" onClick={() => { setSidebarOpen(false); setAddModal(true); }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            New Playlist
          </button>
        </div>

        <div className="sb-section">
          <div className="sb-label">Library</div>
          <button className="sb-item" onClick={() => { setSidebarOpen(false); }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--t2)" strokeWidth="1.8"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>
            <span>Saved Songs</span>
          </button>
          <button className="sb-item" onClick={() => { setSidebarOpen(false); }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--t2)" strokeWidth="1.8"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            <span>Recently Played</span>
          </button>
        </div>

        <div className="sb-section">
          <div className="sb-label">Subscription</div>
          <div className="sb-plan-card">
            <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>Zera Free</div>
            <div style={{ fontSize: 11, color: 'var(--t2)', marginBottom: 12 }}>30-sec previews · Limited skips</div>
            <button className="exec-btn" style={{ width: '100%', fontSize: 12 }}>Upgrade to Premium</button>
          </div>
        </div>
      </aside>

      {/* ── TOP BAR ── */}
      <header className="topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button className="icon-btn" onClick={() => setSidebarOpen(true)}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--t2)" strokeWidth="2" strokeLinecap="round"><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
          </button>
          <div className="logo">
            <svg width="24" height="24" viewBox="0 0 32 32" fill="none">
              <circle cx="16" cy="16" r="14" stroke="url(#zg2)" strokeWidth="2.5"/>
              <path d="M10 20L16 8l6 12" stroke="url(#zg2)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
              <circle cx="16" cy="20" r="2.5" fill="url(#zg2)"/>
              <defs><linearGradient id="zg2" x1="4" y1="4" x2="28" y2="28" gradientUnits="userSpaceOnUse"><stop stopColor="#00f0ff"/><stop offset="1" stopColor="#7000ff"/></linearGradient></defs>
            </svg>
            <span className="logo-text">ZERA</span>
          </div>
        </div>
        <div className="topbar-r">
          <span className="db-badge">● LIVE</span>
          <button className="reset-btn" onClick={() => {
            if (!confirm('Reset database?')) return;
            db.reset(); setCurrentTrack(null); setExtTrack(null); setIsPlaying(false); setProgress(0);
            const a = audioRef.current!; a.pause(); a.src = '';
          }}>↺</button>
        </div>
      </header>

      {/* ── PAGES ── */}
      <main className={`content${hasTrack ? ' with-player' : ''}`}>
        {page === 'home'    && <HomePage    db={db} currentTrack={currentTrack} isPlaying={isPlaying} onPlay={handlePlay} onAddToPlaylist={handleAddToPlaylist} />}
        {page === 'search'  && <SearchPage  db={db} currentTrack={currentTrack} isPlaying={isPlaying} onPlay={handlePlay} onPlayExt={handlePlayExt} extTrack={extTrack} />}
        {page === 'explore' && <ExplorePage onPlayExt={handlePlayExt} extTrack={extTrack} />}
        {page === 'add'     && <LibraryPage db={db} currentTrack={currentTrack} isPlaying={isPlaying} onPlay={handlePlay} onAddToPlaylist={handleAddToPlaylist} />}
      </main>

      {/* ── MINI PLAYER ── */}
      <div className={`mini-player${hasTrack ? ' show' : ''}`}>
        <div className="mp-progress" onClick={e => {
          const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
          const ratio = (e.clientX - rect.left) / rect.width;
          const audio = audioRef.current!;
          if (audio.duration) { audio.currentTime = ratio * audio.duration; setProgress(ratio * 100); }
        }}>
          <div className="mp-progress-fill" style={{ width: `${progress}%` }} />
        </div>

        <div className="mp-inner">
          {/* Track info — left */}
          <div className="mp-left">
            <div className="mp-art" style={{ background: displayArt ? 'transparent' : displayGrad }}>
              {displayArt
                ? <img src={displayArt} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                : null}
            </div>
            <div className="mp-info">
              <div className="mp-title">{displayTitle}</div>
              <div className="mp-artist">{displayArtist}</div>
            </div>
          </div>

          {/* Controls — center */}
          <div className="mp-controls">
            <button className="mp-skip" onClick={() => handleSkip(-1)}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="19 20 9 12 19 4 19 20"/><line x1="5" y1="19" x2="5" y2="5" stroke="currentColor" strokeWidth="2.5"/></svg>
            </button>
            <button className="mp-btn" onClick={handleToggle}>
              {isPlaying
                ? <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>
                : <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>}
            </button>
            <button className="mp-skip" onClick={() => handleSkip(1)}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 4 15 12 5 20 5 4"/><line x1="19" y1="5" x2="19" y2="19" stroke="currentColor" strokeWidth="2.5"/></svg>
            </button>
          </div>

          {/* Wave + duration — right */}
          <div className="mp-right">
            <div className={`mp-wave${isPlaying ? ' on' : ''}`}>
              <div className="wb"/><div className="wb"/><div className="wb"/>
              <div className="wb"/><div className="wb"/>
            </div>
            <div className="mp-dur">{currentTrack ? fmtDur(currentTrack.duration_seconds) : extTrack ? fmtDur(Math.round(extTrack.duration_ms / 1000)) : ''}</div>
          </div>
        </div>
      </div>

      {/* ── BOTTOM NAV ── */}
      <nav className="bottom-nav">
        {NAV.map(({ id, lbl, Icon }) => (
          <button key={id} className={`nav-btn${page === id ? ' on' : ''}`} onClick={() => setPage(id)}>
            <Icon on={page === id} />
            <span className="nav-lbl">{lbl}</span>
          </button>
        ))}
        <button className={`nav-btn add-nav${page === 'add' ? ' on' : ''}`} onClick={() => setPage('add')}>
          <div className="add-nav-ic">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          </div>
          <span className="nav-lbl">Library</span>
        </button>
      </nav>

      {/* ── NEW PLAYLIST MODAL ── */}
      {addModal && (
        <div className="popup-overlay" onClick={e => { if (e.target === e.currentTarget) setAddModal(false); }}>
          <div className="popup-box">
            <div className="popup-ttl">New Playlist</div>
            <input
              autoFocus
              className="search-input-big"
              style={{ marginBottom: 14, borderRadius: 10, padding: '10px 14px' }}
              placeholder="Playlist name…"
              value={newPlName}
              onChange={e => setNewPlName(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') createPlaylist(); }}
            />
            <button className="exec-btn" style={{ width: '100%' }} onClick={createPlaylist}>Create Playlist</button>
            <button className="pp-cancel" style={{ marginTop: 8 }} onClick={() => setAddModal(false)}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}
