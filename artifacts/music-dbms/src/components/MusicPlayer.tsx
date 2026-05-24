import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipForward, SkipBack, PlusCircle, Trash2, Sparkles, Terminal } from 'lucide-react';
import type { DatabaseEngine, Song, Playlist, SqlLog } from '../lib/DatabaseEngine';

interface Props {
  dbInstance: DatabaseEngine;
  logs: SqlLog[];
}

const SONG_NOTES = [261.63, 293.66, 329.63, 349.23, 392.00, 440.00, 493.88, 523.25, 587.33, 659.25, 698.46, 783.99, 880.00];

export default function MusicPlayer({ dbInstance, logs }: Props) {
  const [songs, setSongs] = useState<Song[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [activePlaylistId, setActivePlaylistId] = useState<number | null>(null);
  const [currentTrack, setCurrentTrack] = useState<Song | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackProgress, setPlaybackProgress] = useState(0);
  const [recommendations, setRecommendations] = useState<Song[]>([]);
  const [showAddMenu, setShowAddMenu] = useState<number | null>(null);
  const [waveHeights, setWaveHeights] = useState(Array(24).fill(10));

  // HTML5 Audio — primary player (direct URL, no API needed)
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  // Web Audio API — fallback synthesizer if direct URL fails
  const audioCtxRef = useRef<AudioContext | null>(null);
  const oscillatorsRef = useRef<OscillatorNode[]>([]);
  const gainNodeRef = useRef<GainNode | null>(null);
  const usingFallbackRef = useRef(false);
  const animRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const progressRef = useRef(0);

  useEffect(() => {
    setSongs(dbInstance.getSongs());
    setPlaylists(dbInstance.getPlaylists());
    setRecommendations(dbInstance.getPersonalizedRecommendations(1));
    const unsub = dbInstance.subscribe(() => {
      setPlaylists(dbInstance.getPlaylists());
      setSongs(dbInstance.getSongs());
      setRecommendations(dbInstance.getPersonalizedRecommendations(1));
    });
    return unsub;
  }, [dbInstance]);

  // Animation loop
  useEffect(() => {
    if (isPlaying) {
      const tick = () => {
        setWaveHeights(Array(24).fill(0).map(() => Math.floor(Math.random() * 85) + 15));
        progressRef.current = progressRef.current >= 100 ? 0 : progressRef.current + 0.15;
        setPlaybackProgress(progressRef.current);
        animRef.current = setTimeout(tick, 150);
      };
      tick();
    } else {
      setWaveHeights(Array(24).fill(10));
      if (animRef.current) clearTimeout(animRef.current);
    }
    return () => {
      if (animRef.current) clearTimeout(animRef.current);
    };
  }, [isPlaying]);

  // Stop all audio (both HTML5 and synthesis)
  const stopAudio = useCallback(() => {
    // Stop HTML5 audio
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current.src = '';
      audioElRef.current = null;
    }
    // Stop synthesis oscillators
    oscillatorsRef.current.forEach(osc => {
      try { osc.stop(); } catch (_) { /* already stopped */ }
    });
    oscillatorsRef.current = [];
    if (audioCtxRef.current) {
      audioCtxRef.current.close();
      audioCtxRef.current = null;
    }
    gainNodeRef.current = null;
    usingFallbackRef.current = false;
  }, []);

  // Fallback: Web Audio API synthesis (no network needed)
  const startAudioSynthesis = useCallback((songId: number) => {
    oscillatorsRef.current.forEach(osc => {
      try { osc.stop(); } catch (_) { /* already stopped */ }
    });
    oscillatorsRef.current = [];
    if (audioCtxRef.current) {
      audioCtxRef.current.close();
      audioCtxRef.current = null;
    }

    const ctx = new AudioContext();
    audioCtxRef.current = ctx;

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.12, ctx.currentTime);
    masterGain.connect(ctx.destination);
    gainNodeRef.current = masterGain;

    const baseFreq = SONG_NOTES[songId % SONG_NOTES.length];
    const freqs = [baseFreq, baseFreq * 1.25, baseFreq * 1.5];

    freqs.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = i === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.setValueAtTime(4 + i, ctx.currentTime);
      lfoGain.gain.setValueAtTime(freq * 0.005, ctx.currentTime);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      lfo.start();
      oscGain.gain.setValueAtTime(0, ctx.currentTime);
      oscGain.gain.linearRampToValueAtTime(0.4 - i * 0.1, ctx.currentTime + 0.3);
      osc.connect(oscGain);
      oscGain.connect(masterGain);
      osc.start();
      oscillatorsRef.current.push(osc);
    });
  }, []);

  // Primary: HTML5 Audio with direct URL. Falls back to synthesis on error.
  const startHtmlAudio = useCallback((track: Song) => {
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current.src = '';
    }
    const el = new Audio();
    el.crossOrigin = 'anonymous';
    el.src = track.audio_url;
    el.volume = 0.8;
    audioElRef.current = el;
    usingFallbackRef.current = false;

    el.onerror = () => {
      // URL failed — silently fall back to synthesis
      usingFallbackRef.current = true;
      startAudioSynthesis(track.song_id);
    };

    el.play().catch(() => {
      usingFallbackRef.current = true;
      startAudioSynthesis(track.song_id);
    });
  }, [startAudioSynthesis]);

  const handlePlaySong = useCallback((track: Song) => {
    stopAudio();
    setCurrentTrack(track);
    setIsPlaying(true);
    progressRef.current = 0;
    setPlaybackProgress(0);
    startHtmlAudio(track);
    dbInstance.playSong(track.song_id);
  }, [startHtmlAudio, stopAudio, dbInstance]);

  const handleTogglePlay = useCallback(() => {
    if (!currentTrack) return;
    if (isPlaying) {
      setIsPlaying(false);
      if (usingFallbackRef.current) {
        audioCtxRef.current?.suspend();
      } else {
        audioElRef.current?.pause();
      }
    } else {
      setIsPlaying(true);
      if (usingFallbackRef.current) {
        if (audioCtxRef.current?.state === 'suspended') {
          audioCtxRef.current.resume();
        } else {
          startAudioSynthesis(currentTrack.song_id);
        }
      } else {
        if (audioElRef.current) {
          audioElRef.current.play().catch(() => {
            usingFallbackRef.current = true;
            startAudioSynthesis(currentTrack.song_id);
          });
        } else {
          startHtmlAudio(currentTrack);
        }
      }
    }
  }, [isPlaying, currentTrack, startAudioSynthesis, startHtmlAudio]);

  const handleSkip = useCallback((dir: 1 | -1) => {
    const list = activePlaylistId ? dbInstance.getPlaylistSongs(activePlaylistId) : songs;
    if (!list.length) return;
    const idx = currentTrack ? list.findIndex(s => s.song_id === currentTrack.song_id) : -1;
    const next = list[(idx + dir + list.length) % list.length];
    handlePlaySong(next);
  }, [currentTrack, songs, activePlaylistId, dbInstance, handlePlaySong]);

  const handleAddToPlaylist = (playlistId: number, songId: number) => {
    const res = dbInstance.addSongSafely(playlistId, songId);
    setShowAddMenu(null);
    if (res.status === 'REJECTED') {
      alert(`RDBMS Check Rejected: ${res.message}`);
    }
  };

  const handleRemoveFromPlaylist = (playlistId: number, songId: number) => {
    const start = performance.now();
    dbInstance.playlist_songs = dbInstance.playlist_songs.filter(
      ps => !(ps.playlist_id === playlistId && ps.song_id === songId)
    );
    const playlist = dbInstance.playlists.find(p => p.id === playlistId);
    const song = dbInstance.songs.find(s => s.id === songId);
    if (playlist && song) {
      playlist.song_count -= 1;
      playlist.total_duration_seconds -= song.duration_seconds;
      dbInstance.logSQL(
        `DELETE FROM playlist_songs WHERE playlist_id = ${playlistId} AND song_id = ${songId};`,
        performance.now() - start,
        'COMMIT',
        'Track removed safely from playlist. Trigger fn_playlist_song_removed executed.'
      );
    }
    dbInstance.notify();
  };

  // Cleanup on unmount
  useEffect(() => () => stopAudio(), [stopAudio]);

  const activeSongs = activePlaylistId ? dbInstance.getPlaylistSongs(activePlaylistId) : songs;
  const activePlaylist = playlists.find(p => p.playlist_id === activePlaylistId);

  return (
    <div className="player-layout">
      {/* LEFT PANEL */}
      <div className="player-main">
        {/* NOW PLAYING */}
        <div className="now-playing-jumbo">
          <div className="album-art-jumbo">
            {isPlaying ? '📻' : '🎵'}
          </div>
          <div style={{ flexGrow: 1, zIndex: 1 }}>
            <span style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '2px', color: 'var(--accent-cyan)', fontWeight: 700 }}>
              {isPlaying ? 'Now Streaming' : 'Select a track to stream'}
            </span>
            <h1 style={{ fontSize: '22px', marginTop: '4px', fontWeight: 800 }}>
              {currentTrack ? currentTrack.song_title : 'Welcome to SonicBase'}
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '3px' }}>
              {currentTrack ? `${currentTrack.artist_name} • ${currentTrack.genre}` : 'Your SQL-powered music library engine.'}
            </p>

            {/* Visualizer */}
            <div className="visual-wave-bar">
              {waveHeights.map((h, i) => (
                <div
                  key={i}
                  className="wave-node"
                  style={{
                    height: `${h}%`,
                    backgroundColor: isPlaying ? 'var(--accent-cyan)' : 'var(--text-muted)',
                    boxShadow: isPlaying ? '0 0 8px var(--accent-cyan)' : 'none'
                  }}
                />
              ))}
            </div>

            {/* Controls */}
            <div className="playback-controls">
              <button onClick={() => handleSkip(-1)} className="btn btn-secondary" style={{ padding: '7px', borderRadius: '50%' }}>
                <SkipBack size={14} />
              </button>
              <button
                onClick={currentTrack ? handleTogglePlay : undefined}
                className="btn btn-primary"
                style={{ borderRadius: '50%', width: '38px', height: '38px', padding: 0, opacity: currentTrack ? 1 : 0.4 }}
              >
                {isPlaying ? <Pause size={14} fill="currentColor" /> : <Play size={14} fill="currentColor" style={{ marginLeft: '2px' }} />}
              </button>
              <button onClick={() => handleSkip(1)} className="btn btn-secondary" style={{ padding: '7px', borderRadius: '50%' }}>
                <SkipForward size={14} />
              </button>
              {currentTrack && (
                <span style={{ fontSize: '11px', color: 'var(--text-muted)', marginLeft: '6px' }}>
                  {Math.floor(currentTrack.duration_seconds / 60)}:{(currentTrack.duration_seconds % 60).toString().padStart(2, '0')}
                </span>
              )}
            </div>

            {/* Progress */}
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${playbackProgress}%` }} />
            </div>
          </div>
        </div>

        {/* TRACKS + PLAYLISTS */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 230px', gap: '20px' }}>
          {/* TRACKS */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <h2 style={{ fontSize: '15px', fontWeight: 700 }}>
                {activePlaylist ? `Playlist: ${activePlaylist.playlist_name}` : 'Trending Global Tracks'}
              </h2>
              {activePlaylistId && (
                <button onClick={() => setActivePlaylistId(null)} className="btn btn-secondary" style={{ fontSize: '11px', padding: '4px 10px' }}>
                  Back to All
                </button>
              )}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {activeSongs.map(track => (
                <div
                  key={track.song_id}
                  className={`track-card${currentTrack?.song_id === track.song_id ? ' playing' : ''}`}
                  onClick={() => handlePlaySong(track)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    {currentTrack?.song_id === track.song_id && isPlaying ? (
                      <div className="playing-bars">
                        <div className="playing-bar" />
                        <div className="playing-bar" />
                        <div className="playing-bar" />
                      </div>
                    ) : (
                      <button
                        onClick={e => { e.stopPropagation(); handlePlaySong(track); }}
                        className="btn btn-primary"
                        style={{ borderRadius: '50%', width: '30px', height: '30px', padding: 0, flexShrink: 0 }}
                      >
                        <Play size={9} fill="currentColor" style={{ marginLeft: '1px' }} />
                      </button>
                    )}
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '13px' }}>{track.song_title}</div>
                      <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                        {track.artist_name} • <span style={{ color: 'var(--accent-purple)' }}>{track.genre}</span>
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                      {Math.floor(track.duration_seconds / 60)}:{(track.duration_seconds % 60).toString().padStart(2, '0')}
                    </span>
                    <div style={{ position: 'relative' }} onClick={e => e.stopPropagation()}>
                      <button
                        onClick={() => setShowAddMenu(showAddMenu === track.song_id ? null : track.song_id)}
                        className="btn btn-secondary"
                        style={{ padding: '5px', borderRadius: '50%', border: 'none' }}
                      >
                        <PlusCircle size={14} />
                      </button>
                      {showAddMenu === track.song_id && (
                        <div style={{ position: 'absolute', right: 0, bottom: '32px', backgroundColor: '#0c0d16', border: 'var(--glass-border)', borderRadius: '8px', width: '180px', padding: '6px', zIndex: 100, boxShadow: '0 8px 24px rgba(0,0,0,0.6)' }}>
                          <div style={{ fontSize: '10px', color: 'var(--text-secondary)', padding: '5px 8px', borderBottom: '1px solid rgba(255,255,255,0.05)', marginBottom: '4px' }}>Add to playlist:</div>
                          {playlists.map(p => (
                            <button
                              key={p.playlist_id}
                              onClick={() => handleAddToPlaylist(p.playlist_id, track.song_id)}
                              className="menu-item"
                              style={{ width: '100%', fontSize: '12px', padding: '6px 8px', background: 'none', border: 'none', textAlign: 'left', borderRadius: '5px' }}
                            >
                              📁 {p.playlist_name}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    {activePlaylistId && (
                      <button
                        onClick={e => { e.stopPropagation(); handleRemoveFromPlaylist(activePlaylistId, track.song_id); }}
                        className="btn btn-secondary"
                        style={{ padding: '5px', borderRadius: '50%', color: 'var(--accent-red)', border: 'none' }}
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* PLAYLISTS */}
          <div>
            <h2 style={{ fontSize: '15px', fontWeight: 700, marginBottom: '12px' }}>Your Playlists</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {playlists.map(pl => (
                <div
                  key={pl.playlist_id}
                  onClick={() => setActivePlaylistId(pl.playlist_id)}
                  className="playlist-item-card"
                  style={{
                    backgroundColor: activePlaylistId === pl.playlist_id ? 'var(--bg-card-hover)' : 'var(--bg-card)',
                    borderColor: activePlaylistId === pl.playlist_id ? 'rgba(0, 240, 255, 0.3)' : 'rgba(255,255,255,0.07)'
                  }}
                >
                  <div className="playlist-cover-art" style={{ width: '38px', height: '38px', fontSize: '16px' }}>📁</div>
                  <div style={{ flexGrow: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: '12px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{pl.playlist_name}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                      {pl.song_count} songs • {pl.formatted_duration}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* RECOMMENDATIONS */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
            <Sparkles size={15} style={{ color: 'var(--accent-cyan)' }} />
            <h2 style={{ fontSize: '15px', fontWeight: 700 }}>Personalized Recommendations</h2>
            <span className="badge badge-cyan" style={{ marginLeft: 'auto' }}>RATING ENGINE</span>
          </div>
          <div className="playlist-card-grid">
            {recommendations.map(song => (
              <div
                key={song.song_id}
                onClick={() => handlePlaySong(song)}
                className="playlist-item-card"
                style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '4px', padding: '12px' }}
              >
                <div className="playlist-cover-art" style={{ width: '36px', height: '36px', fontSize: '16px' }}>🔮</div>
                <div style={{ fontWeight: 600, fontSize: '12px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', width: '100%' }}>{song.song_title}</div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{song.artist_name}</div>
                <div style={{ fontSize: '10px', color: 'var(--accent-purple)', fontWeight: 700 }}>{song.genre}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* RIGHT: DBMS LOG */}
      <div className="debugger-sidebar">
        <div className="debugger-header">
          <div className="pulse-node" />
          <Terminal size={15} style={{ color: 'var(--accent-cyan)' }} />
          <span style={{ fontSize: '11px', fontFamily: 'Orbitron', fontWeight: 900, color: 'var(--accent-cyan)' }}>DBMS ENGINE LOG</span>
        </div>
        <div className="log-container">
          {logs.length > 0 ? (
            [...logs].reverse().map((log, idx) => (
              <div key={idx} className="log-entry">
                <div className="log-meta">
                  <span className="log-time">{log.timestamp}</span>
                  <span className={`log-status ${log.status.toLowerCase()}`}>{log.status}</span>
                  <span style={{ fontSize: '10px', color: 'var(--text-muted)', marginLeft: 'auto' }}>{log.duration_ms}ms</span>
                </div>
                <div className="log-sql">{log.statement}</div>
                {log.details && <div className="log-details">{log.details}</div>}
              </div>
            ))
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)', fontSize: '12px', padding: '20px', textAlign: 'center', gap: '10px' }}>
              <Terminal size={28} style={{ opacity: 0.2 }} />
              <span>Click Play on any track to trace SQL operations.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
