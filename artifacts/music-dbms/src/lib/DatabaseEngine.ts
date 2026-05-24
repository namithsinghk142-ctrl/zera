const INITIAL_USERS = [
  { id: 1, username: 'python_papi', email: 'papi@python.io', joined_at: '2026-05-23 12:00:00', status: 'Active' },
  { id: 2, username: 'dj_nugget', email: 'nugget@rdbms.org', joined_at: '2026-05-23 12:05:00', status: 'Active' },
  { id: 3, username: 'synth_wave_fan', email: 'synth@retro.net', joined_at: '2026-05-23 12:10:00', status: 'Active' }
];

const INITIAL_ARTISTS = [
  { id: 1, name: 'Daft Punk', genre: 'Electronic', bio: 'Legendary French electronic music duo active from 1993 to 2021.' },
  { id: 2, name: 'The Weeknd', genre: 'Pop/R&B', bio: 'Canadian singer-songwriter known for his sonic versatility and dark lyricism.' },
  { id: 3, name: 'Hans Zimmer', genre: 'Soundtrack', bio: 'Academy Award-winning German film score composer and music producer.' },
  { id: 4, name: 'Lofi Girl', genre: 'Lo-Fi Chill', bio: 'Curator and pioneer of the lofi hip hop study beats movement.' },
  { id: 5, name: 'Kavinsky', genre: 'Synthwave', bio: 'French synthwave artist and actor drawing inspiration from 80s movie soundtracks.' }
];

const INITIAL_ALBUMS = [
  { id: 1, title: 'Random Access Memories', artist_id: 1, release_year: 2013 },
  { id: 2, title: 'After Hours', artist_id: 2, release_year: 2020 },
  { id: 3, title: 'Interstellar OST', artist_id: 3, release_year: 2014 },
  { id: 4, title: 'Chillhop Sessions', artist_id: 4, release_year: 2021 },
  { id: 5, title: 'Outrun', artist_id: 5, release_year: 2013 }
];

const proxy = (url: string) => `/api/audio?url=${encodeURIComponent(url)}`;

const INITIAL_SONGS = [
  { id: 1,  title: 'Blinding Lights',         album_id: 2, duration_seconds: 200, play_count: 250000, genre: 'Synthwave',     audio_url: proxy('https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/17/b4/8f/17b48f9a-0b93-6bb8-fe1d-3a16623c2cfb/mzaf_9560252727299052414.plus.aac.p.m4a') },
  { id: 2,  title: 'Save Your Tears',         album_id: 2, duration_seconds: 215, play_count: 185000, genre: 'Pop/R&B',       audio_url: proxy('https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/8b/38/17/8b3817e4-c0e9-7e02-2654-3e2ecee93603/mzaf_18415642125637540903.plus.aac.p.m4a') },
  { id: 3,  title: 'After Hours',             album_id: 2, duration_seconds: 361, play_count: 120000, genre: 'Synthwave',     audio_url: proxy('https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/54/2b/61/542b6133-80f7-f30f-4dcf-059490db9d84/mzaf_1539067797902127760.plus.aac.p.m4a') },
  { id: 4,  title: 'Get Lucky',               album_id: 1, duration_seconds: 369, play_count: 142000, genre: 'Disco/Funk',    audio_url: proxy('https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview126/v4/d4/d3/1e/d4d31eb4-7405-b806-8346-3c52ad5b4cf4/mzaf_8095545455942962509.plus.aac.p.m4a') },
  { id: 5,  title: 'Instant Crush',           album_id: 1, duration_seconds: 337, play_count:  98000, genre: 'Synthpop',      audio_url: proxy('https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview126/v4/1a/3b/90/1a3b90d2-b984-b042-1822-e19f388524e0/mzaf_7080651603608009369.plus.aac.p.m4a') },
  { id: 6,  title: 'Lose Yourself to Dance',  album_id: 1, duration_seconds: 353, play_count:  76000, genre: 'Disco/Funk',    audio_url: proxy('https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview116/v4/92/20/4d/92204d1e-e9d5-0062-36e9-3671d508f34c/mzaf_12660190147806239384.plus.aac.p.m4a') },
  { id: 7,  title: 'Cornfield Chase',         album_id: 3, duration_seconds: 126, play_count:  75000, genre: 'Ambient',       audio_url: proxy('https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/3a/ee/23/3aee2300-f6f7-a006-e20f-28092e814cbe/mzaf_1624587954644600228.plus.aac.p.m4a') },
  { id: 8,  title: 'No Time for Caution',     album_id: 3, duration_seconds: 242, play_count:  62000, genre: 'Orchestral',    audio_url: proxy('https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/09/64/da/0964da54-5ebd-ce5e-433b-90d5856311dd/mzaf_7246119774140981457.plus.aac.p.m4a') },
  { id: 9,  title: 'Stay',                    album_id: 3, duration_seconds: 412, play_count:  45000, genre: 'Orchestral',    audio_url: proxy('https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/44/72/8f/44728f74-ac41-a21b-f9f3-846af6bfa5ee/mzaf_2241126915721068041.plus.aac.p.m4a') },
  { id: 10, title: 'Morning Coffee',          album_id: 4, duration_seconds: 180, play_count: 220000, genre: 'Lo-Fi Chill',   audio_url: proxy('https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/68/a5/b9/68a5b963-37b7-9a7c-a223-b5206a304dc9/mzaf_1803990612570547776.plus.aac.p.m4a') },
  { id: 11, title: 'Sleepy Head',             album_id: 4, duration_seconds: 154, play_count: 175000, genre: 'Lo-Fi Chill',   audio_url: proxy('https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview125/v4/ac/ff/f2/acfff2a4-2965-f617-1199-c0670a742e7e/mzaf_15815182421650223558.plus.aac.p.m4a') },
  { id: 12, title: 'Nightcall',               album_id: 5, duration_seconds: 258, play_count: 130000, genre: 'Synthwave',     audio_url: proxy('https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview125/v4/0a/de/fd/0adefd5b-145a-1cc9-f3b5-be89fd0232b9/mzaf_4322553693875273982.plus.aac.p.m4a') },
  { id: 13, title: 'Roadgame',                album_id: 5, duration_seconds: 224, play_count:  69000, genre: 'Synthwave',     audio_url: proxy('https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview115/v4/95/6c/94/956c944e-a6dc-b6aa-96b9-a6c3d21ca33b/mzaf_819520070831607322.plus.aac.p.m4a') },
];

const INITIAL_PLAYLISTS = [
  { id: 1, name: 'Retro Neon Vibes', description: 'Late night drives through a glassmorphic city.', user_id: 1, song_count: 2, total_duration_seconds: 458, created_at: '2026-05-23 12:15:00' },
  { id: 2, name: 'Study Beats', description: 'Maximum concentration ambient soundscapes.', user_id: 2, song_count: 3, total_duration_seconds: 460, created_at: '2026-05-23 12:20:00' }
];

const INITIAL_PLAYLIST_SONGS = [
  { playlist_id: 1, song_id: 4, added_at: '2026-05-23 12:16:00' },
  { playlist_id: 1, song_id: 12, added_at: '2026-05-23 12:17:00' },
  { playlist_id: 2, song_id: 7, added_at: '2026-05-23 12:21:00' },
  { playlist_id: 2, song_id: 10, added_at: '2026-05-23 12:22:00' },
  { playlist_id: 2, song_id: 11, added_at: '2026-05-23 12:23:00' }
];

const INITIAL_AUDIT_LOGS = [
  { id: 1, action_type: 'INSERT_SONG', table_name: 'playlist_songs', details: 'Track ID 4 added to Playlist ID 1', executed_by: 'SQLITE_TRIGGER', timestamp: '2026-05-23 12:16:00' },
  { id: 2, action_type: 'INSERT_SONG', table_name: 'playlist_songs', details: 'Track ID 12 added to Playlist ID 1', executed_by: 'SQLITE_TRIGGER', timestamp: '2026-05-23 12:17:00' },
  { id: 3, action_type: 'INSERT_SONG', table_name: 'playlist_songs', details: 'Track ID 7 added to Playlist ID 2', executed_by: 'SQLITE_TRIGGER', timestamp: '2026-05-23 12:21:00' },
  { id: 4, action_type: 'INSERT_SONG', table_name: 'playlist_songs', details: 'Track ID 10 added to Playlist ID 2', executed_by: 'SQLITE_TRIGGER', timestamp: '2026-05-23 12:22:00' },
  { id: 5, action_type: 'INSERT_SONG', table_name: 'playlist_songs', details: 'Track ID 11 added to Playlist ID 2', executed_by: 'SQLITE_TRIGGER', timestamp: '2026-05-23 12:23:00' }
];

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

class DatabaseEngine {
  users: typeof INITIAL_USERS;
  artists: typeof INITIAL_ARTISTS;
  albums: typeof INITIAL_ALBUMS;
  songs: typeof INITIAL_SONGS;
  playlists: typeof INITIAL_PLAYLISTS;
  playlist_songs: typeof INITIAL_PLAYLIST_SONGS;
  audit_log: typeof INITIAL_AUDIT_LOGS;
  sqlLogs: SqlLog[];
  listeners: Array<() => void>;

  constructor() {
    this.users = [];
    this.artists = [];
    this.albums = [];
    this.songs = [];
    this.playlists = [];
    this.playlist_songs = [];
    this.audit_log = [];
    this.sqlLogs = [];
    this.listeners = [];
    this.reset();
  }

  reset() {
    this.users = JSON.parse(JSON.stringify(INITIAL_USERS));
    this.artists = JSON.parse(JSON.stringify(INITIAL_ARTISTS));
    this.albums = JSON.parse(JSON.stringify(INITIAL_ALBUMS));
    this.songs = JSON.parse(JSON.stringify(INITIAL_SONGS));
    this.playlists = JSON.parse(JSON.stringify(INITIAL_PLAYLISTS));
    this.playlist_songs = JSON.parse(JSON.stringify(INITIAL_PLAYLIST_SONGS));
    this.audit_log = JSON.parse(JSON.stringify(INITIAL_AUDIT_LOGS));
    this.sqlLogs = [];
    this.notify();
  }

  subscribe(callback: () => void) {
    this.listeners.push(callback);
    return () => {
      this.listeners = this.listeners.filter(cb => cb !== callback);
    };
  }

  notify() {
    this.listeners?.forEach(cb => cb());
  }

  logSQL(statement: string, duration_ms: number, status: string, details = '') {
    const log: SqlLog = {
      timestamp: new Date().toLocaleTimeString(),
      statement: statement.trim(),
      duration_ms: Math.round(duration_ms * 100) / 100,
      status,
      details
    };
    this.sqlLogs.push(log);
    if (this.sqlLogs.length > 100) this.sqlLogs.shift();
    this.notify();
  }

  vw_playlist_directory(): Playlist[] {
    return this.playlists.map(p => {
      const user = this.users.find(u => u.id === p.user_id);
      const owner_name = user ? user.username : 'Unknown';
      const hrs = Math.floor(p.total_duration_seconds / 3600);
      const mins = Math.floor((p.total_duration_seconds % 3600) / 60);
      const secs = p.total_duration_seconds % 60;
      const formatted_duration = [
        hrs.toString().padStart(2, '0'),
        mins.toString().padStart(2, '0'),
        secs.toString().padStart(2, '0')
      ].join(':');
      return {
        playlist_id: p.id,
        playlist_name: p.name,
        playlist_description: p.description,
        owner_name,
        song_count: p.song_count,
        total_duration_seconds: p.total_duration_seconds,
        formatted_duration,
        created_at: p.created_at
      };
    });
  }

  vw_trending_tracks(): Song[] {
    return this.songs.map(s => {
      const album = this.albums.find(a => a.id === s.album_id);
      const album_title = album ? album.title : 'Unknown';
      const artist = album ? this.artists.find(art => art.id === album.artist_id) : null;
      const artist_name = artist ? artist.name : 'Unknown';
      const release_year = album ? album.release_year : 0;
      return {
        song_id: s.id,
        song_title: s.title,
        artist_name,
        album_title,
        album_id: s.album_id,
        duration_seconds: s.duration_seconds,
        play_count: s.play_count,
        genre: s.genre,
        release_year,
        audio_url: s.audio_url,
      };
    }).sort((a, b) => b.play_count - a.play_count);
  }

  getSongs(): Song[] {
    return this.vw_trending_tracks();
  }

  getPlaylists(): Playlist[] {
    return this.vw_playlist_directory();
  }

  getPlaylistSongs(playlistId: number): Song[] {
    const links = this.playlist_songs.filter(ps => ps.playlist_id === playlistId);
    const songIds = links.map(l => l.song_id);
    return this.vw_trending_tracks().filter(s => songIds.includes(s.song_id));
  }

  getUsers() {
    return this.users;
  }

  getAuditLogs() {
    return [...this.audit_log].reverse();
  }

  getStats() {
    return {
      users: this.users.length,
      songs: this.songs.length,
      playlists: this.playlists.length,
      audit_logs: this.audit_log.length,
      db_size_bytes: (this.users.length + this.songs.length + this.playlists.length) * 512,
      active_triggers: 2,
      active_views: 2
    };
  }

  playSong(songId: number) {
    const start = performance.now();
    const song = this.songs.find(s => s.id === songId);
    if (!song) return { status: 'ERROR', message: 'Song not found' };
    song.play_count += 1;
    const sql = `UPDATE songs SET play_count = play_count + 1 WHERE id = ${songId};`;
    this.logSQL(sql, performance.now() - start, 'COMMIT', `Incremented play count for song: "${song.title}"`);
    this.notify();
    return { status: 'SUCCESS' };
  }

  getSimilarSongs(songId: number) {
    const targetSong = this.songs.find(s => s.id === songId);
    if (!targetSong) return [];
    const targetAlbum = this.albums.find(a => a.id === targetSong.album_id);
    const targetArtistId = targetAlbum ? targetAlbum.artist_id : null;
    return this.songs
      .filter(s => s.id !== songId)
      .map(s => {
        const album = this.albums.find(a => a.id === s.album_id);
        const artist = album ? this.artists.find(art => art.id === album.artist_id) : null;
        const score = (album && album.artist_id === targetArtistId ? 2 : 0) + (s.genre === targetSong.genre ? 1 : 0);
        return {
          song_id: s.id,
          song_title: s.title,
          artist_name: artist ? artist.name : 'Unknown',
          genre: s.genre,
          play_count: s.play_count,
          similarity_score: score
        };
      })
      .filter(s => s.similarity_score > 0)
      .sort((a, b) => b.similarity_score - a.similarity_score || b.play_count - a.play_count)
      .slice(0, 4);
  }

  getPersonalizedRecommendations(userId: number) {
    const userPlaylists = this.playlists.filter(p => p.user_id === userId).map(p => p.id);
    const userSongIds = this.playlist_songs
      .filter(ps => userPlaylists.includes(ps.playlist_id))
      .map(ps => ps.song_id);
    const userSongs = this.songs.filter(s => userSongIds.includes(s.id));
    const genreCounts: Record<string, number> = {};
    userSongs.forEach(s => {
      genreCounts[s.genre] = (genreCounts[s.genre] || 0) + 1;
    });
    const favoriteGenres = Object.keys(genreCounts).sort((a, b) => genreCounts[b] - genreCounts[a]);
    if (favoriteGenres.length === 0) {
      return this.getSongs().slice(0, 5);
    }
    return this.getSongs()
      .filter(s => !userSongIds.includes(s.song_id) && favoriteGenres.includes(s.genre))
      .sort((a, b) => b.play_count - a.play_count)
      .slice(0, 5);
  }

  executeCustomSQL(rawSql: string) {
    const sql = rawSql.trim().replace(/;$/, '');
    const start = performance.now();
    try {
      if (sql.toUpperCase().startsWith('SELECT')) {
        if (sql.toUpperCase().includes('FROM SONGS') || sql.toUpperCase().includes('VW_TRENDING_TRACKS')) {
          const data = this.vw_trending_tracks();
          this.logSQL(sql, performance.now() - start, 'SUCCESS', `Simulated view return: ${data.length} rows.`);
          return { status: 'SUCCESS', headers: Object.keys(data[0]), rows: data };
        }
        if (sql.toUpperCase().includes('FROM PLAYLISTS') || sql.toUpperCase().includes('VW_PLAYLIST_DIRECTORY')) {
          const data = this.vw_playlist_directory();
          this.logSQL(sql, performance.now() - start, 'SUCCESS', `Simulated view return: ${data.length} rows.`);
          return { status: 'SUCCESS', headers: Object.keys(data[0]), rows: data };
        }
        if (sql.toUpperCase().includes('FROM USERS')) {
          const data = this.users;
          this.logSQL(sql, performance.now() - start, 'SUCCESS', `Simulated user fetch: ${data.length} rows.`);
          return { status: 'SUCCESS', headers: Object.keys(data[0]), rows: data as Record<string, unknown>[] };
        }
        if (sql.toUpperCase().includes('FROM AUDIT_LOG')) {
          const data = this.getAuditLogs();
          this.logSQL(sql, performance.now() - start, 'SUCCESS', `Simulated audit fetch: ${data.length} rows.`);
          return { status: 'SUCCESS', headers: Object.keys(data[0]), rows: data as Record<string, unknown>[] };
        }
        throw new Error('Simulated SQL engine supports: SELECT * FROM [songs | playlists | users | audit_log | vw_trending_tracks | vw_playlist_directory]');
      }
      throw new Error('Custom updates not supported on frontend sandbox. Use Procedures & Transactions panels to run modify scripts.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logSQL(sql, performance.now() - start, 'ROLLBACK', `Execution failed: ${msg}`);
      return { status: 'ERROR', message: msg };
    }
  }

  addSongSafely(playlistId: number, songId: number) {
    const start = performance.now();
    try {
      const playlist = this.playlists.find(p => p.id === playlistId);
      if (!playlist) throw new Error('Playlist does not exist.');
      const song = this.songs.find(s => s.id === songId);
      if (!song) throw new Error('Song does not exist.');
      const duplicate = this.playlist_songs.find(ps => ps.playlist_id === playlistId && ps.song_id === songId);
      if (duplicate) throw new Error('Song is already in the playlist (Unique Constraint Checked).');
      if (playlist.song_count >= 20) throw new Error('Playlist song limit reached (max 20 songs).');
      this.playlist_songs.push({ playlist_id: playlistId, song_id: songId, added_at: new Date().toISOString() });
      playlist.song_count += 1;
      playlist.total_duration_seconds += song.duration_seconds;
      this.audit_log.push({
        id: this.audit_log.length + 1,
        action_type: 'INSERT_SONG',
        table_name: 'playlist_songs',
        details: `Track "${song.title}" added to Playlist "${playlist.name}"`,
        executed_by: 'SQLITE_TRIGGER',
        timestamp: new Date().toISOString()
      });
      this.logSQL('CALL sp_add_song_safely', performance.now() - start, 'COMMIT', 'Track added successfully to playlist.');
      this.notify();
      return { status: 'SUCCESS', message: 'Track added successfully to playlist.' };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logSQL('CALL sp_add_song_safely', performance.now() - start, 'ROLLBACK', `Rejected: ${msg}`);
      return { status: 'REJECTED', message: msg };
    }
  }

  mergePlaylists(sourceId: number, destId: number) {
    const start = performance.now();
    try {
      const source = this.playlists.find(p => p.id === sourceId);
      const dest = this.playlists.find(p => p.id === destId);
      if (!source || !dest) throw new Error('One or both playlists do not exist.');
      const sourceSongs = this.playlist_songs.filter(ps => ps.playlist_id === sourceId).map(ps => ps.song_id);
      let added = 0;
      let skipped = 0;
      sourceSongs.forEach(sid => {
        const res = this.addSongSafely(destId, sid);
        if (res.status === 'SUCCESS') added++;
        else skipped++;
      });
      this.audit_log.push({
        id: this.audit_log.length + 1,
        action_type: 'MERGE_PLAYLISTS',
        table_name: 'playlists',
        details: `Merged Playlist ID ${sourceId} into ID ${destId}. Added ${added}, skipped ${skipped}.`,
        executed_by: 'sp_merge_playlists',
        timestamp: new Date().toISOString()
      });
      this.logSQL('CALL sp_merge_playlists', performance.now() - start, 'COMMIT', `Merged playlists. Added ${added} songs, skipped ${skipped} duplicates.`);
      this.notify();
      return { status: 'SUCCESS', message: `Playlists merged. ${added} added, ${skipped} skipped.` };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logSQL('CALL sp_merge_playlists', performance.now() - start, 'ROLLBACK', `System abort: ${msg}`);
      return { status: 'ERROR', message: msg };
    }
  }

  deactivateUser(userId: number, forceFailure: boolean) {
    const start = performance.now();
    try {
      const user = this.users.find(u => u.id === userId);
      if (!user) throw new Error('User does not exist.');
      if (forceFailure) {
        throw new TypeError("CHECK CONSTRAINT FAILED: Status 'Banned' violated CHECK(status IN ('Active', 'Deactivated')).");
      }
      user.status = 'Deactivated';
      const ownedPlaylists = this.playlists.filter(p => p.user_id === userId).map(p => p.id);
      this.playlists = this.playlists.filter(p => p.user_id !== userId);
      this.playlist_songs = this.playlist_songs.filter(ps => !ownedPlaylists.includes(ps.playlist_id));
      this.audit_log.push({
        id: this.audit_log.length + 1,
        action_type: 'DEACTIVATE_USER',
        table_name: 'users',
        details: `User "${user.username}" deactivated. ${ownedPlaylists.length} playlists purged.`,
        executed_by: 'ADMIN_PORTAL',
        timestamp: new Date().toISOString()
      });
      this.logSQL('BEGIN TRANSACTION; ... COMMIT;', performance.now() - start, 'COMMIT', `Deactivated user ${user.username} and cleaned cascading records.`);
      this.notify();
      return { status: 'SUCCESS', message: `User '${user.username}' deactivated. Content purged.` };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logSQL('BEGIN TRANSACTION; ... ROLLBACK;', performance.now() - start, 'ROLLBACK', `Transaction rolled back: ${msg}`);
      return { status: 'ROLLBACK_SUCCESSFUL', message: `ROLLBACK OCCURRED SAFELY: ${msg} All database edits reverted.` };
    }
  }
}

export const db = new DatabaseEngine();
