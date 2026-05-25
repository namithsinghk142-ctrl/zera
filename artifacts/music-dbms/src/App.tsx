import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { db } from './lib/DatabaseEngine';
import type { Song } from './lib/DatabaseEngine';
import { getArtistStyle, getAlbumArt, fmtDur, PLAYLIST_STYLES } from './lib/artistStyles';
import HomePage from './pages/HomePage';
import SearchPage from './pages/SearchPage';
import ExplorePage from './pages/ExplorePage';
import PlaylistViewModal from './components/PlaylistViewModal';

type Page = 'home' | 'search' | 'explore';

function IcHome({ on }: { on: boolean }) {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={on?'var(--cyan)':'var(--t3)'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={on?{filter:'drop-shadow(0 0 5px var(--cyan))'}:{}}><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>;
}
function IcSearch({ on }: { on: boolean }) {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={on?'var(--cyan)':'var(--t3)'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={on?{filter:'drop-shadow(0 0 5px var(--cyan))'}:{}}><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>;
}
function IcExplore({ on }: { on: boolean }) {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={on?'var(--cyan)':'var(--t3)'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={on?{filter:'drop-shadow(0 0 5px var(--cyan))'}:{}}><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>;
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

interface UserProfile {
  name: string;
  mobile: string;
  avatarUrl: string;
}

export default function App() {
  const [page, setPage]           = useState<Page>('home');
  const [currentTrack, setCurrentTrack] = useState<Song | null>(null);
  const [extTrack, setExtTrack]   = useState<ExternalTrack | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress]   = useState(0);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [newPlModal, setNewPlModal] = useState(false);
  const [newPlName, setNewPlName]  = useState('');
  const [likedIds, setLikedIds]   = useState<Set<number>>(new Set());
  const [shuffle, setShuffle]     = useState(false);
  const [repeat, setRepeat]       = useState(false);
  const [volume, setVolume]       = useState(() => { try { return parseFloat(localStorage.getItem('zera_volume') ?? '1'); } catch { return 1; } });
  const [, forceUpdate]           = useState(0);
  const [addPlModal, setAddPlModal] = useState<number | null>(null);
  const [likedExtTracks, setLikedExtTracks] = useState<ExternalTrack[]>(() => {
    try {
      const newData = localStorage.getItem('zera_liked_ext_tracks');
      if (newData) return JSON.parse(newData) as ExternalTrack[];
    } catch { /* ignore */ }
    return [];
  });
  const likedExtIds = useMemo(() => new Set(likedExtTracks.map(t => t.id)), [likedExtTracks]);
  const extTracksMapRef = useRef<Map<number, ExternalTrack>>((() => {
    try {
      const tracks: ExternalTrack[] = JSON.parse(localStorage.getItem('zera_ext_tracks') ?? '[]');
      return new Map(tracks.map(t => [t.id, t]));
    } catch { return new Map(); }
  })());
  const extPlaylistMapRef = useRef<Map<number, ExternalTrack[]>>((() => {
    try {
      const raw = JSON.parse(localStorage.getItem('zera_ext_playlists') ?? '{}') as Record<string, ExternalTrack[]>;
      return new Map(Object.entries(raw).map(([k, v]) => [Number(k), v]));
    } catch { return new Map(); }
  })());
  const [recentExtPlayed, setRecentExtPlayed] = useState<ExternalTrack[]>(() => {
    try { return JSON.parse(localStorage.getItem('zera_recent_ext') ?? '[]') as ExternalTrack[]; }
    catch { return []; }
  });
  const [viewPlaylistId, setViewPlaylistId] = useState<number | null>(null);
  const [trackInfoOpen, setTrackInfoOpen] = useState(false);
  const [likedMusicOpen, setLikedMusicOpen] = useState(false);
  const [addExtPlTrack, setAddExtPlTrack] = useState<ExternalTrack | null>(null);
  const [premiumOpen, setPremiumOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const likedExtTracksRef = useRef<ExternalTrack[]>([]);

  const sessionKey = useMemo(() => {
    let key = localStorage.getItem('zera_session_key');
    if (!key) {
      key = Date.now().toString(36) + Math.random().toString(36).slice(2);
      localStorage.setItem('zera_session_key', key);
    }
    return key;
  }, []);

  const [profile, setProfile] = useState<UserProfile>(() => {
    try { return JSON.parse(localStorage.getItem('zera_profile') ?? '') as UserProfile; }
    catch { return { name: 'zera_user', mobile: '', avatarUrl: '' }; }
  });
  const [editProfile, setEditProfile] = useState<UserProfile>({ name: '', mobile: '', avatarUrl: '' });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const audioRef    = useRef<HTMLAudioElement | null>(null);
  const progressRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const queueRef    = useRef<Song[]>([]);
  const [splashDone, setSplashDone] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setSplashDone(true), 1600);
    return () => clearTimeout(timer);
  }, []);

  // Load user data from database on mount
  useEffect(() => {
    fetch('/api/user/' + sessionKey)
      .then(r => r.json())
      .then((data: { exists: boolean; profile?: UserProfile; likedExtTracks?: ExternalTrack[]; extPlaylists?: Record<string, ExternalTrack[]>; volume?: number }) => {
        if (!data.exists) return;
        if (data.profile && data.profile.name) {
          setProfile(data.profile);
          localStorage.setItem('zera_profile', JSON.stringify(data.profile));
        }
        if (Array.isArray(data.likedExtTracks)) {
          setLikedExtTracks(prev => {
            const dbTracks = data.likedExtTracks as ExternalTrack[];
            // Merge: keep any in-session likes not yet in DB
            const merged = [...dbTracks];
            for (const t of prev) {
              if (!merged.some(x => x.id === t.id)) merged.push(t);
            }
            if (merged.length > 0) {
              localStorage.setItem('zera_liked_ext_tracks', JSON.stringify(merged));
            }
            return merged.length > 0 ? merged : prev;
          });
        }
        if (data.extPlaylists) {
          const map = new Map(Object.entries(data.extPlaylists).map(([k, v]) => [Number(k), v as ExternalTrack[]]));
          extPlaylistMapRef.current = map;
          localStorage.setItem('zera_ext_playlists', JSON.stringify(data.extPlaylists));
        }
        if (data.volume !== undefined) {
          setVolume(data.volume);
          localStorage.setItem('zera_volume', String(data.volume));
          if (audioRef.current) audioRef.current.volume = data.volume;
        }
      })
      .catch(() => {});
  }, [sessionKey]);

  // Keep ref in sync so handleLikeExt can read latest without stale closure
  useEffect(() => { likedExtTracksRef.current = likedExtTracks; }, [likedExtTracks]);

  const showToast = useCallback((msg: string) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast(msg);
    toastTimerRef.current = setTimeout(() => setToast(null), 2200);
  }, []);

  // Auto-save liked tracks to DB whenever they change
  useEffect(() => {
    if (likedExtTracks.length === 0) return;
    const key = localStorage.getItem('zera_session_key') ?? '';
    if (!key) return;
    const timer = setTimeout(() => {
      fetch('/api/user/' + key, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ likedExtTracks }),
      }).catch(() => {});
    }, 800);
    return () => clearTimeout(timer);
  }, [likedExtTracks]);

  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'none';
    audio.volume = parseFloat(localStorage.getItem('zera_volume') ?? '1');
    audioRef.current = audio;
    audio.addEventListener('ended', () => {
      setRepeat(rep => {
        if (rep) { audio.currentTime = 0; audio.play().catch(() => {}); return rep; }
        setShuffle(shuf => {
          setCurrentTrack(prev => {
            if (!prev) return prev;
            const tracks = queueRef.current.length > 0 ? queueRef.current : db.getSongs();
            let next: typeof tracks[0];
            if (shuf) {
              next = tracks[Math.floor(Math.random() * tracks.length)];
            } else {
              const idx = tracks.findIndex(t => t.song_id === prev.song_id);
              next = tracks[(idx + 1) % tracks.length];
            }
            if (next) { audio.src = next.audio_url; audio.play().catch(() => {}); db.playSong(next.song_id); }
            return next ?? prev;
          });
          return shuf;
        });
        return rep;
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

  useEffect(() => db.subscribe(() => {
    forceUpdate(n => n + 1);
    setLikedIds(new Set(db.likedSongIds));
  }), []);

  const handlePlay = useCallback((song: Song, queue?: Song[]) => {
    const audio = audioRef.current!;
    setCurrentTrack(song); setExtTrack(null);
    setIsPlaying(true); setProgress(0);
    audio.src = song.audio_url;
    audio.play().catch(() => {});
    db.playSong(song.song_id);
    queueRef.current = queue ?? db.getSongs();
  }, []);

  const handlePlayExt = useCallback((t: ExternalTrack) => {
    if (!t.preview_url) return;
    const audio = audioRef.current!;
    setExtTrack(t); setCurrentTrack(null);
    setIsPlaying(true); setProgress(0);
    audio.src = t.preview_url;
    audio.play().catch(() => {});
    extTracksMapRef.current.set(t.id, t);
    localStorage.setItem('zera_ext_tracks', JSON.stringify([...extTracksMapRef.current.values()]));
    setRecentExtPlayed(prev => {
      const next = [t, ...prev.filter(x => x.id !== t.id)].slice(0, 20);
      localStorage.setItem('zera_recent_ext', JSON.stringify(next));
      return next;
    });
  }, []);

  const handleToggle = useCallback(() => {
    const audio = audioRef.current!;
    if (!(currentTrack || extTrack)) return;
    if (isPlaying) { audio.pause(); setIsPlaying(false); }
    else           { audio.play().catch(() => {}); setIsPlaying(true); }
  }, [isPlaying, currentTrack, extTrack]);

  const handleSkip = useCallback((dir: 1 | -1) => {
    if (!currentTrack) return;
    const tracks = queueRef.current.length > 0 ? queueRef.current : db.getSongs();
    if (shuffle) {
      const next = tracks[Math.floor(Math.random() * tracks.length)];
      handlePlay(next, tracks);
    } else {
      const idx = tracks.findIndex(t => t.song_id === currentTrack.song_id);
      handlePlay(tracks[(idx + dir + tracks.length) % tracks.length], tracks);
    }
  }, [currentTrack, handlePlay, shuffle]);

  const handleAddToPlaylist = useCallback((songId: number) => {
    const playlists = db.getPlaylists();
    if (playlists.length === 0) { setNewPlModal(true); return; }
    setAddPlModal(songId);
  }, []);

  const handleLike = useCallback((songId: number) => {
    db.toggleLike(songId);
  }, []);

  const handleLikeExt = useCallback((t: ExternalTrack) => {
    const wasLiked = likedExtTracksRef.current.some(x => x.id === t.id);
    setLikedExtTracks(prev => {
      const alreadyLiked = prev.some(x => x.id === t.id);
      const next = alreadyLiked ? prev.filter(x => x.id !== t.id) : [...prev, t];
      localStorage.setItem('zera_liked_ext_tracks', JSON.stringify(next));
      return next;
    });
    showToast(wasLiked ? '✕  Removed from Liked Music' : '♥  Added to Liked Music');
  }, [showToast]);

  const handleAddExtToPlaylist = useCallback((t: ExternalTrack, playlistId: number) => {
    extTracksMapRef.current.set(t.id, t);
    const cur = extPlaylistMapRef.current.get(playlistId) ?? [];
    if (cur.some(x => x.id === t.id)) { forceUpdate(n => n + 1); return; }
    extPlaylistMapRef.current.set(playlistId, [...cur, t]);
    const obj: Record<string, ExternalTrack[]> = {};
    extPlaylistMapRef.current.forEach((v, k) => { obj[String(k)] = v; });
    localStorage.setItem('zera_ext_playlists', JSON.stringify(obj));
    localStorage.setItem('zera_ext_tracks', JSON.stringify([...extTracksMapRef.current.values()]));
    forceUpdate(n => n + 1);
  }, []);

  const createPlaylist = () => {
    const n = newPlName.trim();
    if (!n) return;
    db.createPlaylist(n);
    setNewPlName(''); setNewPlModal(false);
  };

  const openProfile = () => {
    setEditProfile({ ...profile });
    setProfileOpen(true);
  };
  const saveToDb = useCallback((overrides?: { profile?: UserProfile; likedExtTracks?: ExternalTrack[]; volume?: number }) => {
    const plObj: Record<string, ExternalTrack[]> = {};
    extPlaylistMapRef.current.forEach((v, k) => { plObj[String(k)] = v; });
    fetch('/api/user/' + sessionKey, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        profile: overrides?.profile ?? profile,
        likedExtTracks: overrides?.likedExtTracks ?? likedExtTracks,
        extPlaylists: plObj,
        volume: overrides?.volume ?? volume,
      }),
    }).catch(() => {});
  }, [sessionKey, profile, likedExtTracks, volume]);

  const saveProfile = () => {
    const p = { ...editProfile };
    setProfile(p);
    localStorage.setItem('zera_profile', JSON.stringify(p));
    saveToDb({ profile: p });
    setProfileOpen(false);
  };
  const handleAvatarFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => setEditProfile(p => ({ ...p, avatarUrl: ev.target?.result as string }));
    reader.readAsDataURL(file);
  };

  const displayTitle  = extTrack ? extTrack.title  : (currentTrack?.song_title ?? '—');
  const displayArtist = extTrack ? extTrack.artist  : (currentTrack?.artist_name ?? '');
  const displayArt    = extTrack ? extTrack.artwork : (currentTrack ? getAlbumArt(currentTrack.album_id) : null);
  const displayGrad   = currentTrack ? getArtistStyle(currentTrack.album_id).grad : 'linear-gradient(135deg,#1a1b2e,#0c0d18)';
  const hasTrack      = !!(currentTrack || extTrack);
  const recentlyPlayed = db.getRecentlyPlayed();

  const initials = profile.name.slice(0, 2).toUpperCase();

  return (
    <div style={{ position: 'relative', height: '100vh', overflow: 'hidden' }}>
      {/* ── LOGO SPLASH ── */}
      <div className={`logo-splash${splashDone ? ' done' : ''}`}>
        <img src="/logo.png" alt="ZERA" className="splash-img" />
        <span className="splash-text">ZERA</span>
      </div>

      <div className="amb" />

      {/* ── SIDEBAR OVERLAY ── */}
      {sidebarOpen && <div className="sb-overlay" onClick={() => setSidebarOpen(false)} />}
      <aside className={`sidebar${sidebarOpen ? ' open' : ''}`}>
        {/* Profile header */}
        <div className="sb-head" onClick={openProfile} style={{ cursor: 'pointer' }}>
          <div className="sb-avatar" style={profile.avatarUrl ? { padding: 0, overflow: 'hidden' } : {}}>
            {profile.avatarUrl
              ? <img src={profile.avatarUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              : initials}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="sb-uname">{profile.name}</div>
            <div className="sb-plan">Free Plan · <span style={{ color: 'var(--cyan)' }}>Upgrade</span></div>
          </div>
          <button className="icon-btn" onClick={e => { e.stopPropagation(); setSidebarOpen(false); }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--t2)" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>

        {/* Recently Played in sidebar */}
        {recentlyPlayed.length > 0 && (
          <div className="sb-section">
            <div className="sb-label">Recently Played</div>
            {recentlyPlayed.slice(0, 5).map(s => (
              <button key={s.song_id} className="sb-item" onClick={() => { handlePlay(s); setSidebarOpen(false); }}>
                <div style={{ width: 34, height: 34, borderRadius: 8, overflow: 'hidden', background: getArtistStyle(s.album_id).grad, flexShrink: 0 }}>
                  {getAlbumArt(s.album_id) && <img src={getAlbumArt(s.album_id)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
                </div>
                <div style={{ flex: 1, textAlign: 'left', minWidth: 0 }}>
                  <div style={{ fontSize: 12, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.song_title}</div>
                  <div style={{ fontSize: 11, color: 'var(--t2)' }}>{s.artist_name}</div>
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Liked Music */}
        <div className="sb-section">
          <div className="sb-label">Your Library</div>
          <button className="sb-item sb-liked" onClick={() => { setLikedMusicOpen(true); setSidebarOpen(false); }}>
            <div style={{ width: 34, height: 34, borderRadius: 8, background: 'linear-gradient(135deg,#8B2BE2,#ff0055)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="white" stroke="none"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
            </div>
            <div style={{ flex: 1, textAlign: 'left', minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 600 }}>Liked Music</div>
              <div style={{ fontSize: 11, color: 'var(--t2)' }}>{likedIds.size + likedExtTracks.length} songs</div>
            </div>
          </button>

          {db.getPlaylists().map((p, i) => (
            <button key={p.playlist_id} className="sb-item" onClick={() => { setViewPlaylistId(p.playlist_id); setSidebarOpen(false); }}>
              <div style={{ width: 34, height: 34, borderRadius: 8, background: PLAYLIST_STYLES[i % 4].grad, flexShrink: 0 }} />
              <div style={{ flex: 1, textAlign: 'left', minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.playlist_name}</div>
                <div style={{ fontSize: 11, color: 'var(--t2)' }}>{p.song_count} songs</div>
              </div>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--t3)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
            </button>
          ))}
          <button className="sb-add-pl" onClick={() => { setSidebarOpen(false); setNewPlModal(true); }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            New Playlist
          </button>
        </div>

        <div className="sb-section">
          <div className="sb-label">Subscription</div>
          <div className="sb-plan-card">
            <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>Zera Free</div>
            <div style={{ fontSize: 11, color: 'var(--t2)', marginBottom: 12 }}>30-sec previews · Limited skips</div>
            <button className="exec-btn" style={{ width: '100%', fontSize: 12 }} onClick={() => { setSidebarOpen(false); setPremiumOpen(true); }}>Upgrade to Premium</button>
          </div>
        </div>
      </aside>

      {/* ── TOPBAR ── */}
      <header className="topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 }}>
          <button className="icon-btn" onClick={() => setSidebarOpen(true)}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--t2)" strokeWidth="2" strokeLinecap="round"><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
          </button>
          <div className="logo">
            <img src="/logo.png" alt="logo" className="logo-img" />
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
        {page === 'home'    && <HomePage    db={db} currentTrack={currentTrack} extTrack={extTrack} isPlaying={isPlaying} onPlay={handlePlay} onPlayExt={handlePlayExt} onAddToPlaylist={handleAddToPlaylist} onLike={handleLike} likedIds={likedIds} likedExtIds={likedExtIds} onLikeExt={handleLikeExt} recentExtPlayed={recentExtPlayed} extTracksMap={extTracksMapRef.current} onOpenPlaylist={id => setViewPlaylistId(id)} />}
        {page === 'search'  && <SearchPage  db={db} currentTrack={currentTrack} isPlaying={isPlaying} onPlay={handlePlay} onPlayExt={handlePlayExt} extTrack={extTrack} onLike={handleLike} likedIds={likedIds} likedExtIds={likedExtIds} onLikeExt={handleLikeExt} onAddToPlaylist={handleAddToPlaylist} onAddExtToPlaylist={t => setAddExtPlTrack(t)} />}
        {page === 'explore' && <ExplorePage onPlayExt={handlePlayExt} extTrack={extTrack} />}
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
          <div className="mp-left">
            <div
              className="mp-art"
              style={{ background: displayArt ? 'transparent' : displayGrad, cursor: hasTrack ? 'pointer' : 'default' }}
              onClick={() => hasTrack && setTrackInfoOpen(o => !o)}
              title="Track info"
            >
              {displayArt && <img src={displayArt} alt="" style={{ width:'100%', height:'100%', objectFit:'cover' }} />}
            </div>
            <div className="mp-info">
              <div className="mp-title">{displayTitle}</div>
              <div className="mp-artist">{displayArtist}</div>
            </div>
            {(currentTrack || extTrack) && (() => {
              const isLiked = currentTrack ? likedIds.has(currentTrack.song_id) : likedExtIds.has(extTrack!.id);
              return (
                <>
                  <button
                    className={`mp-like${isLiked ? ' liked' : ''}`}
                    onClick={() => currentTrack ? handleLike(currentTrack.song_id) : handleLikeExt(extTrack!)}
                    title="Like"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill={isLiked ? 'var(--pink)' : 'none'} stroke={isLiked ? 'var(--pink)' : 'var(--t3)'} strokeWidth="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
                  </button>
                  {currentTrack && (
                    <button
                      className="mp-like"
                      onClick={() => handleAddToPlaylist(currentTrack.song_id)}
                      title="Add to playlist"
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--t3)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                    </button>
                  )}
                  {extTrack && (
                    <button
                      className="mp-like"
                      onClick={() => setAddExtPlTrack(extTrack)}
                      title="Add to playlist"
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--t3)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                    </button>
                  )}
                </>
              );
            })()}
          </div>

          <div className="mp-controls">
            <button className={`mp-mode${shuffle ? ' on' : ''}`} onClick={() => setShuffle(s => !s)} title="Shuffle">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/></svg>
            </button>
            <button className="mp-skip" onClick={() => handleSkip(-1)}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="19 20 9 12 19 4 19 20"/><line x1="5" y1="19" x2="5" y2="5" stroke="currentColor" strokeWidth="2.5"/></svg>
            </button>
            <button className="mp-btn" onClick={handleToggle}>
              {isPlaying
                ? <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>
                : <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>}
            </button>
            <button className="mp-skip" onClick={() => handleSkip(1)}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 4 15 12 5 20 5 4"/><line x1="19" y1="5" x2="19" y2="19" stroke="currentColor" strokeWidth="2.5"/></svg>
            </button>
            <button className={`mp-mode${repeat ? ' on' : ''}`} onClick={() => setRepeat(r => !r)} title="Repeat">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>
            </button>
          </div>

          <div className="mp-right">
            <div className={`mp-wave${isPlaying ? ' on' : ''}`}>
              <div className="wb"/><div className="wb"/><div className="wb"/>
              <div className="wb"/><div className="wb"/>
            </div>
            <div className="mp-vol-wrap">
              <button
                className="mp-vol-icon"
                title={volume === 0 ? 'Unmute' : 'Mute'}
                onClick={() => {
                  const next = volume === 0 ? 0.7 : 0;
                  setVolume(next);
                  localStorage.setItem('zera_volume', String(next));
                  if (audioRef.current) audioRef.current.volume = next;
                }}
              >
                {volume === 0 ? (
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" stroke="none" opacity="0.5"/>
                    <line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/>
                  </svg>
                ) : (
                  <svg width="13" height="13" viewBox="0 0 10 14" fill="none">
                    <polygon points="1,3.5 4.5,1 4.5,6 8.5,2 5.5,2 9,0 9,14 5.5,12 8.5,12 4.5,8 4.5,13 1,10.5" fill="none"/>
                    <polygon points="6,0 2,5 5,5 2,14 8,7 5,7" fill="url(#zv)" opacity={volume < 0.05 ? 0.3 : 1}/>
                    <defs>
                      <linearGradient id="zv" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#00d4ff"/>
                        <stop offset="100%" stopColor="#a855f7"/>
                      </linearGradient>
                    </defs>
                  </svg>
                )}
              </button>
              <div className="mp-vol-track-wrap">
                <div className="mp-vol-track-bg"/>
                <div className="mp-vol-track-fill" style={{ width: `${volume * 100}%` }}/>
                <input
                  type="range"
                  className="mp-vol-slider"
                  min={0} max={1} step={0.02}
                  value={volume}
                  onChange={e => {
                    const v = Number(e.target.value);
                    setVolume(v);
                    localStorage.setItem('zera_volume', String(v));
                    if (audioRef.current) audioRef.current.volume = v;
                  }}
                />
              </div>
            </div>
            <div className="mp-dur">
              {currentTrack ? fmtDur(currentTrack.duration_seconds) : extTrack ? fmtDur(Math.round(extTrack.duration_ms/1000)) : ''}
            </div>
          </div>
        </div>
      </div>

      {/* ── TRACK INFO PANEL ── */}
      {trackInfoOpen && hasTrack && (
        <div className="tinfo-overlay" onClick={() => setTrackInfoOpen(false)}>
          <div className="tinfo-panel" onClick={e => e.stopPropagation()}>
            <div className="tinfo-drag-handle"/>
            <div className="tinfo-art-wrap">
              <div className="tinfo-art" style={{ background: displayArt ? 'transparent' : displayGrad }}>
                {displayArt && <img src={displayArt} alt="" style={{ width:'100%', height:'100%', objectFit:'cover', borderRadius:16 }} />}
                {!displayArt && <span style={{ fontSize: 52 }}>{displayTitle.slice(0,1)}</span>}
              </div>
              <div className="tinfo-art-glow" style={{ background: displayGrad }}/>
            </div>
            <div className="tinfo-title">{displayTitle}</div>
            <div className="tinfo-artist">{displayArtist}</div>
            <div className="tinfo-badges">
              {(currentTrack?.genre || extTrack?.genre) && (
                <span className="badge badge-cyan">{currentTrack?.genre ?? extTrack?.genre}</span>
              )}
              {currentTrack && <span className="badge badge-purple">Local Library</span>}
              {extTrack && <span className="badge badge-orange">iTunes Preview</span>}
            </div>
            {currentTrack && (
              <div className="tinfo-db-card">
                <div className="tinfo-db-header">
                  <span style={{ color:'var(--accent-orange)', fontWeight:700, fontSize:10, letterSpacing:'1.5px' }}>ORACLE DB · songs</span>
                  <span style={{ color:'var(--text-muted)', fontSize:10 }}>ROW #{currentTrack.song_id}</span>
                </div>
                {[
                  ['song_id', currentTrack.song_id],
                  ['title', `'${currentTrack.song_title}'`],
                  ['artist_name', `'${currentTrack.artist_name}'`],
                  ['genre', `'${currentTrack.genre}'`],
                  ['duration_seconds', currentTrack.duration_seconds],
                  ['album_title', `'${currentTrack.album_title}'`],
                ].map(([k, v]) => (
                  <div key={String(k)} className="tinfo-db-row">
                    <span className="tinfo-db-key">{String(k)}</span>
                    <span className="tinfo-db-val">{String(v)}</span>
                  </div>
                ))}
              </div>
            )}
            <button className="tinfo-close" onClick={() => setTrackInfoOpen(false)}>✕ Close</button>
          </div>
        </div>
      )}

      {/* ── BOTTOM NAV (3 tabs only) ── */}
      <nav className="bottom-nav">
        {NAV.map(({ id, lbl, Icon }) => (
          <button key={id} className={`nav-btn${page === id ? ' on' : ''}`} onClick={() => setPage(id)}>
            <Icon on={page === id} />
            <span className="nav-lbl">{lbl}</span>
          </button>
        ))}
      </nav>

      {/* ── NEW PLAYLIST MODAL ── */}
      {newPlModal && (
        <div className="popup-overlay" onClick={e => { if (e.target === e.currentTarget) setNewPlModal(false); }}>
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
            <button className="exec-btn" style={{ width: '100%' }} onClick={createPlaylist}>Create</button>
            <button className="pp-cancel" style={{ marginTop: 8 }} onClick={() => setNewPlModal(false)}>Cancel</button>
          </div>
        </div>
      )}

      {/* ── PLAYLIST VIEW MODAL ── */}
      {viewPlaylistId !== null && (
        <PlaylistViewModal
          playlistId={viewPlaylistId}
          currentTrack={currentTrack}
          extTrack={extTrack}
          isPlaying={isPlaying}
          onPlay={handlePlay}
          onPlayExt={handlePlayExt}
          onClose={() => setViewPlaylistId(null)}
          onChanged={() => forceUpdate(n => n + 1)}
          likedIds={likedIds}
          onLike={handleLike}
          likedExtIds={likedExtIds}
          onLikeExt={handleLikeExt}
          extTracks={extPlaylistMapRef.current.get(viewPlaylistId) ?? []}
          onRemoveExt={t => {
            const cur = extPlaylistMapRef.current.get(viewPlaylistId) ?? [];
            extPlaylistMapRef.current.set(viewPlaylistId, cur.filter(x => x.id !== t.id));
            const obj: Record<string, ExternalTrack[]> = {};
            extPlaylistMapRef.current.forEach((v, k) => { obj[String(k)] = v; });
            localStorage.setItem('zera_ext_playlists', JSON.stringify(obj));
            forceUpdate(n => n + 1);
          }}
        />
      )}

      {/* ── ADD TO PLAYLIST MODAL ── */}
      {addPlModal !== null && (() => {
        const playlists = db.getPlaylists();
        return (
          <div className="popup-overlay" onClick={e => { if (e.target === e.currentTarget) setAddPlModal(null); }}>
            <div className="popup-box atp-box">
              <div className="popup-ttl">Add to Playlist</div>
              <div className="atp-list">
                {playlists.map((p, i) => (
                  <button key={p.playlist_id} className="atp-item" onClick={() => {
                    const r = db.addSongSafely(p.playlist_id, addPlModal);
                    if (r.status !== 'REJECTED') setAddPlModal(null);
                    else forceUpdate(n => n + 1);
                  }}>
                    <div style={{ width: 40, height: 40, borderRadius: 10, background: PLAYLIST_STYLES[i % 4].grad, flexShrink: 0 }} />
                    <div style={{ flex: 1, textAlign: 'left', minWidth: 0 }}>
                      <div style={{ fontSize: 14, fontWeight: 600 }}>{p.playlist_name}</div>
                      <div style={{ fontSize: 11, color: 'var(--t2)', marginTop: 2 }}>{p.song_count} songs</div>
                    </div>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--t3)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
                  </button>
                ))}
                <button className="atp-new" onClick={() => { setAddPlModal(null); setNewPlModal(true); }}>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                  New Playlist
                </button>
              </div>
              <button className="pp-cancel" style={{ marginTop: 4 }} onClick={() => setAddPlModal(null)}>Cancel</button>
            </div>
          </div>
        );
      })()}

      {/* ── LIKED MUSIC MODAL ── */}
      {likedMusicOpen && (() => {
        const libLiked = db.getLikedSongs();
        const extLiked = likedExtTracks;
        return (
          <div className="popup-overlay" onClick={e => { if (e.target === e.currentTarget) setLikedMusicOpen(false); }}>
            <div className="popup-box pl-view-box">
              <div className="pl-view-header" style={{ background: 'linear-gradient(135deg,#8B2BE2,#ff0055)' }}>
                <button className="icon-btn pl-back-btn" onClick={() => setLikedMusicOpen(false)}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
                </button>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 18, color: 'white' }}>Liked Music</div>
                  <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.7)', marginTop: 2 }}>{libLiked.length + extLiked.length} songs</div>
                </div>
              </div>
              <div className="pl-song-list" style={{ overflowY: 'auto', flex: 1 }}>
                {libLiked.length === 0 && extLiked.length === 0 && (
                  <div className="empty-state" style={{ padding: '32px 0' }}>
                    <div style={{ fontSize: 32, marginBottom: 8 }}>♥</div>
                    <div style={{ fontSize: 13, color: 'var(--t2)' }}>Like songs to see them here</div>
                  </div>
                )}
                {libLiked.map((s, i) => {
                  const art = getAlbumArt(s.album_id);
                  const st = getArtistStyle(s.album_id);
                  const playing = currentTrack?.song_id === s.song_id && isPlaying;
                  return (
                    <div key={`lib-${s.song_id}`} className={`pl-song-row${playing ? ' playing' : ''}`} onClick={() => { handlePlay(s); setLikedMusicOpen(false); }}>
                      <div className="pl-song-num">{playing ? <svg width="11" height="11" viewBox="0 0 24 24" fill="var(--cyan)"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg> : i + 1}</div>
                      <div style={{ width: 38, height: 38, borderRadius: 8, overflow: 'hidden', background: st.grad, flexShrink: 0 }}>
                        {art && <img src={art} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 13, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: playing ? 'var(--cyan)' : 'var(--text)' }}>{s.song_title}</div>
                        <div style={{ fontSize: 11, color: 'var(--t2)', marginTop: 2 }}>{s.artist_name}</div>
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--t3)', flexShrink: 0 }}>{fmtDur(s.duration_seconds)}</div>
                      <button className="pl-like-btn liked" onClick={e => { e.stopPropagation(); handleLike(s.song_id); }}>
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="var(--pink)" stroke="var(--pink)" strokeWidth="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
                      </button>
                    </div>
                  );
                })}
                {extLiked.map((t, i) => {
                  const playing = extTrack?.id === t.id && isPlaying;
                  return (
                    <div key={`ext-${t.id}`} className={`pl-song-row${playing ? ' playing' : ''}`} onClick={() => { handlePlayExt(t); setLikedMusicOpen(false); }}>
                      <div className="pl-song-num">{playing ? <svg width="11" height="11" viewBox="0 0 24 24" fill="var(--cyan)"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg> : libLiked.length + i + 1}</div>
                      <div style={{ width: 38, height: 38, borderRadius: 8, overflow: 'hidden', flexShrink: 0 }}>
                        <img src={t.artwork} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 13, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: playing ? 'var(--cyan)' : 'var(--text)' }}>{t.title}</div>
                        <div style={{ fontSize: 11, color: 'var(--t2)', marginTop: 2 }}>{t.artist}</div>
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--t3)', flexShrink: 0 }}>iTunes</div>
                      <button className="pl-like-btn liked" onClick={e => { e.stopPropagation(); handleLikeExt(t); }}>
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="var(--pink)" stroke="var(--pink)" strokeWidth="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })()}

      {/* ── ADD EXT TO PLAYLIST MODAL ── */}
      {addExtPlTrack !== null && (() => {
        const playlists = db.getPlaylists();
        return (
          <div className="popup-overlay" onClick={e => { if (e.target === e.currentTarget) setAddExtPlTrack(null); }}>
            <div className="popup-box" style={{ maxWidth: 340 }}>
              <div className="popup-ttl">Add to Playlist</div>
              <div style={{ fontSize: 12, color: 'var(--t2)', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 10 }}>
                {addExtPlTrack.artwork && <img src={addExtPlTrack.artwork} alt="" style={{ width: 36, height: 36, borderRadius: 6, objectFit: 'cover' }} />}
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{addExtPlTrack.title} · {addExtPlTrack.artist}</span>
              </div>
              {playlists.length === 0 ? (
                <div style={{ textAlign: 'center', color: 'var(--t2)', fontSize: 13, padding: '12px 0' }}>No playlists yet. Create one first!</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 280, overflowY: 'auto' }}>
                  {playlists.map((p, i) => {
                    const inPl = (extPlaylistMapRef.current.get(p.playlist_id) ?? []).some(x => x.id === addExtPlTrack.id);
                    return (
                      <button key={p.playlist_id}
                        onClick={() => { if (!inPl) { handleAddExtToPlaylist(addExtPlTrack, p.playlist_id); forceUpdate(n => n+1); } setAddExtPlTrack(null); }}
                        style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', borderRadius: 10, background: inPl ? 'rgba(0,212,255,0.08)' : 'var(--card)', border: `1px solid ${inPl ? 'rgba(0,212,255,0.3)' : 'var(--border)'}`, cursor: inPl ? 'default' : 'pointer', color: 'var(--text)' }}>
                        <div style={{ width: 30, height: 30, borderRadius: 6, background: PLAYLIST_STYLES[i % 4].grad, flexShrink: 0 }} />
                        <div style={{ flex: 1, textAlign: 'left', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 13, fontWeight: 600 }}>{p.playlist_name}</div>
                        {inPl && <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--cyan)" strokeWidth="2.5" strokeLinecap="round"><polyline points="20 6 9 17 4 12"/></svg>}
                      </button>
                    );
                  })}
                </div>
              )}
              <button className="pp-cancel" style={{ marginTop: 12 }} onClick={() => setAddExtPlTrack(null)}>Cancel</button>
            </div>
          </div>
        );
      })()}

      {/* ── PREMIUM PLANS MODAL ── */}
      {premiumOpen && (
        <div className="popup-overlay" onClick={e => { if (e.target === e.currentTarget) setPremiumOpen(false); }}>
          <div className="popup-box" style={{ maxWidth: 380, padding: 0, overflow: 'hidden' }}>
            <div style={{ background: 'linear-gradient(135deg,#1DB954 0%,#00d4ff 60%,#a855f7 100%)', padding: '28px 24px 20px', textAlign: 'center' }}>
              <img src="/logo.png" alt="ZERA" style={{ width: 52, height: 52, objectFit: 'contain', filter: 'drop-shadow(0 0 10px rgba(255,255,255,0.5))' }} />
              <div style={{ fontWeight: 900, fontSize: 22, color: 'white', marginTop: 8 }}>Go Premium</div>
              <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.85)', marginTop: 4 }}>Unlimited music, no previews, full tracks</div>
            </div>
            <div style={{ padding: '20px 20px 8px', display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[
                { label: 'Monthly', price: '₹67', sub: 'per month', badge: null as string | null, highlight: false },
                { label: '6 Months', price: '₹200', sub: '₹33/month · Save 50%', badge: 'POPULAR' as string | null, highlight: true },
                { label: 'Yearly', price: '₹600', sub: '₹50/month · Best Value', badge: 'BEST DEAL' as string | null, highlight: false },
              ].map(plan => (
                <button key={plan.label} style={{
                  display: 'flex', alignItems: 'center', gap: 14, padding: '14px 16px',
                  borderRadius: 14, border: plan.highlight ? '2px solid var(--cyan)' : '1px solid var(--border)',
                  background: plan.highlight ? 'rgba(0,212,255,0.08)' : 'var(--card)',
                  cursor: 'pointer', position: 'relative', width: '100%', textAlign: 'left',
                  transition: 'transform 0.1s, box-shadow 0.1s',
                }} onClick={() => { setPremiumOpen(false); showToast(`🎵  ${plan.label} plan selected — payment coming soon!`); }}
                  onMouseEnter={e => { (e.currentTarget as HTMLElement).style.transform = 'scale(1.02)'; (e.currentTarget as HTMLElement).style.boxShadow = plan.highlight ? '0 4px 20px rgba(0,212,255,0.3)' : '0 4px 16px rgba(0,0,0,0.4)'; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform = ''; (e.currentTarget as HTMLElement).style.boxShadow = ''; }}
                >
                  {plan.badge && (
                    <div style={{ position: 'absolute', top: -10, right: 14, background: plan.highlight ? 'var(--cyan)' : 'var(--pink)', color: plan.highlight ? '#000' : '#fff', fontSize: 9, fontWeight: 800, padding: '2px 8px', borderRadius: 20, letterSpacing: 1 }}>{plan.badge}</div>
                  )}
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: 15, color: plan.highlight ? 'var(--cyan)' : 'var(--text)' }}>{plan.label}</div>
                    <div style={{ fontSize: 11, color: 'var(--t2)', marginTop: 2 }}>{plan.sub}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: 900, fontSize: 22, color: plan.highlight ? 'var(--cyan)' : 'var(--text)' }}>{plan.price}</div>
                  </div>
                </button>
              ))}
            </div>
            <div style={{ padding: '12px 20px 20px', textAlign: 'center' }}>
              <div style={{ fontSize: 10, color: 'var(--t3)', marginBottom: 12 }}>Cancel anytime · Secure payment</div>
              <button className="pp-cancel" onClick={() => setPremiumOpen(false)}>Maybe Later</button>
            </div>
          </div>
        </div>
      )}

      {/* ── TOAST NOTIFICATION ── */}
      {toast && (
        <div style={{
          position: 'fixed', bottom: 96, left: '50%', transform: 'translateX(-50%)',
          background: 'rgba(20,20,28,0.96)', color: 'white', padding: '10px 22px',
          borderRadius: 24, fontSize: 13, fontWeight: 600, zIndex: 99999,
          backdropFilter: 'blur(20px)', border: '1px solid rgba(255,255,255,0.12)',
          boxShadow: '0 8px 32px rgba(0,0,0,0.5)', whiteSpace: 'nowrap',
          pointerEvents: 'none',
          animation: 'toastIn 0.2s ease',
        }}>
          {toast}
        </div>
      )}

      {/* ── PROFILE MODAL ── */}
      {profileOpen && (
        <div className="popup-overlay" onClick={e => { if (e.target === e.currentTarget) setProfileOpen(false); }}>
          <div className="popup-box profile-box">
            <div className="popup-ttl">Edit Profile</div>

            {/* Avatar */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, marginBottom: 20 }}>
              <div
                className="profile-avatar-big"
                style={{ background: editProfile.avatarUrl ? 'transparent' : 'var(--grad)', cursor: 'pointer' }}
                onClick={() => fileInputRef.current?.click()}
              >
                {editProfile.avatarUrl
                  ? <img src={editProfile.avatarUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
                  : <span style={{ fontSize: 28, fontWeight: 800 }}>{editProfile.name.slice(0,2).toUpperCase() || 'Z'}</span>}
                <div className="avatar-edit-overlay">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                </div>
              </div>
              <div style={{ fontSize: 11, color: 'var(--t2)' }}>Tap to change photo</div>
              <input ref={fileInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleAvatarFile} />
            </div>

            <label className="profile-label">Display Name</label>
            <input
              className="profile-input"
              placeholder="Your name"
              value={editProfile.name}
              onChange={e => setEditProfile(p => ({ ...p, name: e.target.value }))}
            />

            <label className="profile-label">Mobile Number</label>
            <input
              className="profile-input"
              placeholder="+1 234 567 8900"
              value={editProfile.mobile}
              onChange={e => setEditProfile(p => ({ ...p, mobile: e.target.value }))}
            />

            <button className="exec-btn" style={{ width: '100%', marginTop: 8 }} onClick={saveProfile}>Save Changes</button>
            <button className="pp-cancel" style={{ marginTop: 8 }} onClick={() => setProfileOpen(false)}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}
