const INITIAL_USERS = [
  { id: 1, username: 'zera_user', email: 'user@zera.music', joined_at: '2026-05-23 12:00:00', status: 'Active' },
];

const INITIAL_ARTISTS = [
  { id: 1, name: 'Daft Punk',   genre: 'Electronic',   bio: 'Legendary French electronic music duo active from 1993 to 2021.' },
  { id: 2, name: 'The Weeknd',  genre: 'Pop/R&B',       bio: 'Canadian singer-songwriter known for his sonic versatility and dark lyricism.' },
  { id: 3, name: 'Hans Zimmer', genre: 'Soundtrack',    bio: 'Academy Award-winning German film score composer and music producer.' },
  { id: 4, name: 'Lofi Girl',   genre: 'Lo-Fi Chill',   bio: 'Curator and pioneer of the lofi hip hop study beats movement.' },
  { id: 5, name: 'Kavinsky',    genre: 'Synthwave',     bio: 'French synthwave artist drawing inspiration from 80s movie soundtracks.' }
];

const INITIAL_ALBUMS = [
  { id: 1, title: 'Random Access Memories', artist_id: 1, release_year: 2013 },
  { id: 2, title: 'After Hours',             artist_id: 2, release_year: 2020 },
  { id: 3, title: 'Interstellar OST',        artist_id: 3, release_year: 2014 },
  { id: 4, title: 'Chillhop Sessions',       artist_id: 4, release_year: 2021 },
  { id: 5, title: 'Outrun',                  artist_id: 5, release_year: 2013 }
];

const proxy = (url: string) => `/api/audio?url=${encodeURIComponent(url)}`;

const INITIAL_SONGS = [
  { id: 1,  title: 'Blinding Lights',        album_id: 2, duration_seconds: 200, play_count: 250000, daily_plays: 85000, genre: 'Synthwave',   audio_url: proxy('https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/17/b4/8f/17b48f9a-0b93-6bb8-fe1d-3a16623c2cfb/mzaf_9560252727299052414.plus.aac.p.m4a') },
  { id: 2,  title: 'Save Your Tears',        album_id: 2, duration_seconds: 215, play_count: 185000, daily_plays: 68000, genre: 'Pop/R&B',     audio_url: proxy('https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/8b/38/17/8b3817e4-c0e9-7e02-2654-3e2ecee93603/mzaf_18415642125637540903.plus.aac.p.m4a') },
  { id: 3,  title: 'After Hours',            album_id: 2, duration_seconds: 361, play_count: 120000, daily_plays: 42000, genre: 'Synthwave',   audio_url: proxy('https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/54/2b/61/542b6133-80f7-f30f-4dcf-059490db9d84/mzaf_1539067797902127760.plus.aac.p.m4a') },
  { id: 4,  title: 'Get Lucky',              album_id: 1, duration_seconds: 369, play_count: 142000, daily_plays: 52000, genre: 'Disco/Funk',  audio_url: proxy('https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview126/v4/d4/d3/1e/d4d31eb4-7405-b806-8346-3c52ad5b4cf4/mzaf_8095545455942962509.plus.aac.p.m4a') },
  { id: 5,  title: 'Instant Crush',          album_id: 1, duration_seconds: 337, play_count:  98000, daily_plays: 35000, genre: 'Synthpop',    audio_url: proxy('https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview126/v4/1a/3b/90/1a3b90d2-b984-b042-1822-e19f388524e0/mzaf_7080651603608009369.plus.aac.p.m4a') },
  { id: 6,  title: 'Lose Yourself to Dance', album_id: 1, duration_seconds: 353, play_count:  76000, daily_plays: 25000, genre: 'Disco/Funk',  audio_url: proxy('https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview116/v4/92/20/4d/92204d1e-e9d5-0062-36e9-3671d508f34c/mzaf_12660190147806239384.plus.aac.p.m4a') },
  { id: 7,  title: 'Cornfield Chase',        album_id: 3, duration_seconds: 126, play_count:  75000, daily_plays: 28000, genre: 'Ambient',     audio_url: proxy('https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/3a/ee/23/3aee2300-f6f7-a006-e20f-28092e814cbe/mzaf_1624587954644600228.plus.aac.p.m4a') },
  { id: 8,  title: 'No Time for Caution',    album_id: 3, duration_seconds: 242, play_count:  62000, daily_plays: 22000, genre: 'Orchestral',  audio_url: proxy('https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/09/64/da/0964da54-5ebd-ce5e-433b-90d5856311dd/mzaf_7246119774140981457.plus.aac.p.m4a') },
  { id: 9,  title: 'Stay',                   album_id: 3, duration_seconds: 412, play_count:  45000, daily_plays: 16000, genre: 'Orchestral',  audio_url: proxy('https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/44/72/8f/44728f74-ac41-a21b-f9f3-846af6bfa5ee/mzaf_2241126915721068041.plus.aac.p.m4a') },
  { id: 10, title: 'Morning Coffee',         album_id: 4, duration_seconds: 180, play_count: 220000, daily_plays: 72000, genre: 'Lo-Fi Chill', audio_url: proxy('https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/68/a5/b9/68a5b963-37b7-9a7c-a223-b5206a304dc9/mzaf_1803990612570547776.plus.aac.p.m4a') },
  { id: 11, title: 'Sleepy Head',            album_id: 4, duration_seconds: 154, play_count: 175000, daily_plays: 60000, genre: 'Lo-Fi Chill', audio_url: proxy('https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview125/v4/ac/ff/f2/acfff2a4-2965-f617-1199-c0670a742e7e/mzaf_15815182421650223558.plus.aac.p.m4a') },
  { id: 12, title: 'Nightcall',              album_id: 5, duration_seconds: 258, play_count: 130000, daily_plays: 45000, genre: 'Synthwave',   audio_url: proxy('https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview125/v4/0a/de/fd/0adefd5b-145a-1cc9-f3b5-be89fd0232b9/mzaf_4322553693875273982.plus.aac.p.m4a') },
  { id: 13, title: 'Roadgame',               album_id: 5, duration_seconds: 224, play_count:  69000, daily_plays: 19000, genre: 'Synthwave',   audio_url: proxy('https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview115/v4/95/6c/94/956c944e-a6dc-b6aa-96b9-a6c3d21ca33b/mzaf_819520070831607322.plus.aac.p.m4a') },
];

const INITIAL_PLAYLISTS: Array<{ id: number; name: string; description: string; user_id: number; song_count: number; total_duration_seconds: number; created_at: string }> = [];
const INITIAL_PLAYLIST_SONGS: Array<{ playlist_id: number; song_id: number; added_at: string }> = [];

export interface SqlLog {
  timestamp: string;
  statement: string;
  duration_ms: number;
  status: string;
  details: string;
}

export interface Song {
  song_id: number;
  song_title: string;
  artist_name: string;
  album_title: string;
  album_id: number;
  duration_seconds: number;
  play_count: number;
  daily_plays: number;
  genre: string;
  release_year: number;
  audio_url: string;
}

export interface Playlist {
  playlist_id: number;
  playlist_name: string;
  playlist_description: string;
  owner_name: string;
  song_count: number;
  total_duration_seconds: number;
  formatted_duration: string;
  created_at: string;
}

function api(path: string, opts?: RequestInit) {
  return fetch(`/api${path}`, {
    headers: { 'content-type': 'application/json' },
    ...opts,
  }).catch(() => null);
}

class DatabaseEngine {
  users: typeof INITIAL_USERS;
  artists: typeof INITIAL_ARTISTS;
  albums: typeof INITIAL_ALBUMS;
  songs: typeof INITIAL_SONGS;
  playlists: typeof INITIAL_PLAYLISTS;
  playlist_songs: typeof INITIAL_PLAYLIST_SONGS;
  sqlLogs: SqlLog[];
  listeners: Array<() => void>;

  recentlyPlayedIds: number[];
  likedSongIds: Set<number>;

  constructor() {
    this.users          = JSON.parse(JSON.stringify(INITIAL_USERS));
    this.artists        = JSON.parse(JSON.stringify(INITIAL_ARTISTS));
    this.albums         = JSON.parse(JSON.stringify(INITIAL_ALBUMS));
    this.songs          = JSON.parse(JSON.stringify(INITIAL_SONGS));
    this.playlists      = JSON.parse(JSON.stringify(INITIAL_PLAYLISTS));
    this.playlist_songs = JSON.parse(JSON.stringify(INITIAL_PLAYLIST_SONGS));
    this.sqlLogs        = [];
    this.listeners      = [];
    this.recentlyPlayedIds = [];
    this.likedSongIds   = new Set();
    this._loadFromApi();
  }

  private async _loadFromApi() {
    try {
      const res = await api('/state');
      if (!res || !res.ok) return;
      const data = await res.json() as {
        playlists: Array<{ id: number; name: string; description: string; user_id: number; created_at: string }>;
        playlistSongs: Array<{ playlist_id: number; song_id: number; added_at: string }>;
        likedSongIds: number[];
        recentlyPlayedIds: number[];
        songStats: Array<{ song_id: number; play_count: number; daily_plays: number }>;
      };

      this.playlists = data.playlists.map(p => {
        const pSongs = data.playlistSongs.filter(ps => ps.playlist_id === p.id);
        const totalDur = pSongs.reduce((sum, ps) => {
          const song = this.songs.find(s => s.id === ps.song_id);
          return sum + (song?.duration_seconds ?? 0);
        }, 0);
        return {
          id: p.id,
          name: p.name,
          description: p.description,
          user_id: p.user_id,
          song_count: pSongs.length,
          total_duration_seconds: totalDur,
          created_at: p.created_at,
        };
      });

      this.playlist_songs = data.playlistSongs.map(ps => ({
        playlist_id: ps.playlist_id,
        song_id: ps.song_id,
        added_at: typeof ps.added_at === 'string' ? ps.added_at : new Date(ps.added_at).toISOString(),
      }));

      this.likedSongIds = new Set(data.likedSongIds);
      this.recentlyPlayedIds = data.recentlyPlayedIds;

      for (const stat of data.songStats) {
        const song = this.songs.find(s => s.id === stat.song_id);
        if (song) {
          song.play_count = stat.play_count;
          song.daily_plays = stat.daily_plays;
        }
      }

      this.notify();
    } catch {
    }
  }

  reset() {
    this.users          = JSON.parse(JSON.stringify(INITIAL_USERS));
    this.artists        = JSON.parse(JSON.stringify(INITIAL_ARTISTS));
    this.albums         = JSON.parse(JSON.stringify(INITIAL_ALBUMS));
    this.songs          = JSON.parse(JSON.stringify(INITIAL_SONGS));
    this.playlists      = JSON.parse(JSON.stringify(INITIAL_PLAYLISTS));
    this.playlist_songs = JSON.parse(JSON.stringify(INITIAL_PLAYLIST_SONGS));
    this.sqlLogs        = [];
    this.recentlyPlayedIds = [];
    this.likedSongIds   = new Set();
    this.notify();
  }

  subscribe(callback: () => void) {
    this.listeners.push(callback);
    return () => { this.listeners = this.listeners.filter(cb => cb !== callback); };
  }

  notify() { this.listeners?.forEach(cb => cb()); }

  logSQL(statement: string, duration_ms: number, status: string, details = '') {
    const log: SqlLog = {
      timestamp: new Date().toLocaleTimeString(),
      statement: statement.trim(),
      duration_ms: Math.round(duration_ms * 100) / 100,
      status, details
    };
    this.sqlLogs.push(log);
    if (this.sqlLogs.length > 100) this.sqlLogs.shift();
    this.notify();
  }

  vw_playlist_directory(): Playlist[] {
    return this.playlists.map(p => {
      const user = this.users.find(u => u.id === p.user_id);
      const hrs  = Math.floor(p.total_duration_seconds / 3600);
      const mins = Math.floor((p.total_duration_seconds % 3600) / 60);
      const secs = p.total_duration_seconds % 60;
      return {
        playlist_id: p.id,
        playlist_name: p.name,
        playlist_description: p.description,
        owner_name: user ? user.username : 'Unknown',
        song_count: p.song_count,
        total_duration_seconds: p.total_duration_seconds,
        formatted_duration: [hrs, mins, secs].map(n => String(n).padStart(2, '0')).join(':'),
        created_at: p.created_at
      };
    });
  }

  private _mapSong(s: typeof INITIAL_SONGS[0]): Song {
    const album   = this.albums.find(a => a.id === s.album_id);
    const artist  = album ? this.artists.find(art => art.id === album.artist_id) : null;
    return {
      song_id: s.id,
      song_title: s.title,
      artist_name: artist?.name ?? 'Unknown',
      album_title: album?.title ?? 'Unknown',
      album_id: s.album_id,
      duration_seconds: s.duration_seconds,
      play_count: s.play_count,
      daily_plays: s.daily_plays,
      genre: s.genre,
      release_year: album?.release_year ?? 0,
      audio_url: s.audio_url,
    };
  }

  vw_trending_tracks(): Song[] {
    return this.songs.map(s => this._mapSong(s)).sort((a, b) => b.daily_plays - a.daily_plays);
  }

  getSongs(): Song[] { return this.vw_trending_tracks(); }

  getPlaylists(): Playlist[] { return this.vw_playlist_directory(); }

  getPlaylistSongs(playlistId: number): Song[] {
    if (playlistId === -1) return this.getLikedSongs();
    const ids = this.playlist_songs.filter(ps => ps.playlist_id === playlistId).map(l => l.song_id);
    return this.vw_trending_tracks().filter(s => ids.includes(s.song_id));
  }

  getRecentlyPlayed(): Song[] {
    return this.recentlyPlayedIds
      .map(id => this.songs.find(s => s.id === id))
      .filter(Boolean)
      .map(s => this._mapSong(s!));
  }

  isLiked(songId: number): boolean { return this.likedSongIds.has(songId); }

  toggleLike(songId: number) {
    if (this.likedSongIds.has(songId)) { this.likedSongIds.delete(songId); }
    else                                { this.likedSongIds.add(songId); }
    api(`/songs/${songId}/like`, { method: 'POST' });
    this.notify();
  }

  getLikedSongs(): Song[] {
    return this.vw_trending_tracks().filter(s => this.likedSongIds.has(s.song_id));
  }

  playSong(songId: number) {
    const start = performance.now();
    const song = this.songs.find(s => s.id === songId);
    if (!song) return { status: 'ERROR', message: 'Song not found' };
    song.play_count += 1;
    song.daily_plays += 1;
    this.recentlyPlayedIds = [songId, ...this.recentlyPlayedIds.filter(id => id !== songId)].slice(0, 20);
    const sql = `UPDATE songs SET play_count = play_count + 1, daily_plays = daily_plays + 1 WHERE id = ${songId};`;
    this.logSQL(sql, performance.now() - start, 'COMMIT', `Incremented play count for "${song.title}"`);
    api(`/songs/${songId}/play`, { method: 'POST' });
    this.notify();
    return { status: 'SUCCESS' };
  }

  getUsers() { return this.users; }

  getStats() {
    return {
      users: this.users.length,
      songs: this.songs.length,
      playlists: this.playlists.length,
      db_size_bytes: (this.users.length + this.songs.length + this.playlists.length) * 512,
      active_triggers: 2,
      active_views: 2
    };
  }

  createPlaylist(name: string) {
    const id = Math.max(0, ...this.playlists.map(p => p.id)) + 1;
    this.playlists.push({ id, name, description: '', user_id: 1, song_count: 0, total_duration_seconds: 0, created_at: new Date().toISOString() });
    this.logSQL(`INSERT INTO playlists (name) VALUES ('${name}');`, 1, 'COMMIT', `Playlist "${name}" created.`);
    api('/playlists', { method: 'POST', body: JSON.stringify({ name }) });
    this.notify();
    return id;
  }

  addSongSafely(playlistId: number, songId: number) {
    const start = performance.now();
    try {
      const playlist = this.playlists.find(p => p.id === playlistId);
      if (!playlist) throw new Error('Playlist does not exist.');
      const song = this.songs.find(s => s.id === songId);
      if (!song) throw new Error('Song does not exist.');
      const dup = this.playlist_songs.find(ps => ps.playlist_id === playlistId && ps.song_id === songId);
      if (dup) throw new Error('Song is already in the playlist.');
      if (playlist.song_count >= 20) throw new Error('Playlist song limit reached (max 20).');
      this.playlist_songs.push({ playlist_id: playlistId, song_id: songId, added_at: new Date().toISOString() });
      playlist.song_count += 1;
      playlist.total_duration_seconds += song.duration_seconds;
      this.logSQL(`BEGIN sp_add_song_safely(${playlistId}, ${songId}); END;`, performance.now() - start, 'COMMIT', `"${song.title}" added to "${playlist.name}"`);
      api(`/playlists/${playlistId}/songs`, { method: 'POST', body: JSON.stringify({ songId }) });
      this.notify();
      return { status: 'SUCCESS', message: 'Track added successfully.' };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logSQL(`BEGIN sp_add_song_safely(${playlistId}, ${songId}); END;`, performance.now() - start, 'ROLLBACK', `Rejected: ${msg}`);
      return { status: 'REJECTED', message: msg };
    }
  }

  removeSongFromPlaylist(playlistId: number, songId: number) {
    const start = performance.now();
    const playlist = this.playlists.find(p => p.id === playlistId);
    const before = this.playlist_songs.length;
    this.playlist_songs = this.playlist_songs.filter(ps => !(ps.playlist_id === playlistId && ps.song_id === songId));
    if (playlist && this.playlist_songs.length < before) {
      playlist.song_count = Math.max(0, playlist.song_count - 1);
      const song = this.songs.find(s => s.id === songId);
      if (song) playlist.total_duration_seconds = Math.max(0, playlist.total_duration_seconds - song.duration_seconds);
      this.logSQL(`DELETE FROM playlist_songs WHERE playlist_id=${playlistId} AND song_id=${songId};`, performance.now() - start, 'COMMIT', `Removed song from playlist.`);
      api(`/playlists/${playlistId}/songs/${songId}`, { method: 'DELETE' });
      this.notify();
    }
  }

  mergePlaylists(sourceId: number, destId: number) {
    const start = performance.now();
    try {
      const source = this.playlists.find(p => p.id === sourceId);
      const dest   = this.playlists.find(p => p.id === destId);
      if (!source || !dest) throw new Error('One or both playlists do not exist.');
      const sourceSongs = this.playlist_songs.filter(ps => ps.playlist_id === sourceId).map(ps => ps.song_id);
      let added = 0, skipped = 0;
      sourceSongs.forEach(sid => {
        const r = this.addSongSafely(destId, sid);
        r.status === 'SUCCESS' ? added++ : skipped++;
      });
      this.logSQL(`BEGIN sp_merge_playlists(${sourceId}, ${destId}); END;`, performance.now() - start, 'COMMIT', `Merged. Added ${added}, skipped ${skipped}.`);
      this.notify();
      return { status: 'SUCCESS', message: `Playlists merged. ${added} added, ${skipped} skipped.` };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logSQL(`BEGIN sp_merge_playlists(${sourceId}, ${destId}); END;`, performance.now() - start, 'ROLLBACK', msg);
      return { status: 'ERROR', message: msg };
    }
  }
}

export type { DatabaseEngine };
export const db = new DatabaseEngine();
