import React, { useState } from 'react';
import { FileCode, BookOpen, CheckCircle } from 'lucide-react';

type Section = {
  title: string;
  color: string;
  queries: { label: string; sql: string; note: string }[];
};

const SECTIONS: Section[] = [
  {
    title: 'Section 0: Database Schema — CREATE TABLE',
    color: '#00d4ff',
    queries: [
      {
        label: 'Sequences (Auto-Increment IDs)',
        sql: `-- Oracle uses SEQUENCES instead of AUTO_INCREMENT
CREATE SEQUENCE seq_users      START WITH 1 INCREMENT BY 1 NOCACHE NOCYCLE;
CREATE SEQUENCE seq_artists    START WITH 1 INCREMENT BY 1 NOCACHE NOCYCLE;
CREATE SEQUENCE seq_albums     START WITH 1 INCREMENT BY 1 NOCACHE NOCYCLE;
CREATE SEQUENCE seq_songs      START WITH 1 INCREMENT BY 1 NOCACHE NOCYCLE;
CREATE SEQUENCE seq_genres     START WITH 1 INCREMENT BY 1 NOCACHE NOCYCLE;
CREATE SEQUENCE seq_playlists  START WITH 1 INCREMENT BY 1 NOCACHE NOCYCLE;
CREATE SEQUENCE seq_audit      START WITH 1 INCREMENT BY 1 NOCACHE NOCYCLE;`,
        note: 'Oracle does not support AUTO_INCREMENT. Sequences provide thread-safe incrementing IDs. NOCACHE prevents gaps from cached values being lost on crash.'
      },
      {
        label: 'GENRES Table',
        sql: `CREATE TABLE genres (
  id          NUMBER        DEFAULT seq_genres.NEXTVAL PRIMARY KEY,
  name        VARCHAR2(50)  NOT NULL UNIQUE,
  description VARCHAR2(200) DEFAULT 'No description provided',
  CONSTRAINT chk_genre_name CHECK (LENGTH(name) >= 2)
);`,
        note: 'Separate GENRES entity satisfies 3NF — genre details are a separate concern from songs. UNIQUE on name prevents duplicates.'
      },
      {
        label: 'USERS Table',
        sql: `CREATE TABLE users (
  id          NUMBER         DEFAULT seq_users.NEXTVAL,
  username    VARCHAR2(50)   NOT NULL,
  email       VARCHAR2(100)  NOT NULL,
  joined_at   DATE           DEFAULT SYSDATE,
  status      VARCHAR2(20)   DEFAULT 'Active',
  CONSTRAINT pk_users      PRIMARY KEY (id),
  CONSTRAINT uq_users_email UNIQUE (email),
  CONSTRAINT uq_users_uname UNIQUE (username),
  CONSTRAINT chk_user_status
    CHECK (status IN ('Active', 'Inactive', 'Deactivated'))
);`,
        note: 'SYSDATE provides current date (Oracle equivalent of NOW()). CHECK constraint restricts status to valid enum values.'
      },
      {
        label: 'ARTISTS Table',
        sql: `CREATE TABLE artists (
  id     NUMBER         DEFAULT seq_artists.NEXTVAL,
  name   VARCHAR2(100)  NOT NULL,
  genre  VARCHAR2(50),
  bio    VARCHAR2(500)  DEFAULT 'Biography not available',
  CONSTRAINT pk_artists PRIMARY KEY (id),
  CONSTRAINT uq_artists_name UNIQUE (name),
  CONSTRAINT chk_artist_name CHECK (LENGTH(name) >= 2)
);`,
        note: 'UNIQUE on artist name prevents duplicate entries. VARCHAR2 is Oracle\'s variable-length string type (vs VARCHAR in MySQL).'
      },
      {
        label: 'ALBUMS Table',
        sql: `CREATE TABLE albums (
  id           NUMBER        DEFAULT seq_albums.NEXTVAL,
  title        VARCHAR2(150) NOT NULL,
  artist_id    NUMBER        NOT NULL,
  release_year NUMBER(4)     NOT NULL,
  CONSTRAINT pk_albums        PRIMARY KEY (id),
  CONSTRAINT fk_albums_artist FOREIGN KEY (artist_id) REFERENCES artists(id)
    ON DELETE CASCADE,
  CONSTRAINT chk_album_year
    CHECK (release_year >= 1900 AND release_year <= 2100)
);`,
        note: 'ON DELETE CASCADE means deleting an artist also removes all their albums. CHECK constraint validates the year range.'
      },
      {
        label: 'SONGS Table',
        sql: `CREATE TABLE songs (
  id               NUMBER        DEFAULT seq_songs.NEXTVAL,
  title            VARCHAR2(200) NOT NULL,
  album_id         NUMBER        NOT NULL,
  genre_id         NUMBER,
  duration_seconds NUMBER        NOT NULL,
  play_count       NUMBER        DEFAULT 0,
  CONSTRAINT pk_songs        PRIMARY KEY (id),
  CONSTRAINT fk_songs_album  FOREIGN KEY (album_id)  REFERENCES albums(id) ON DELETE CASCADE,
  CONSTRAINT fk_songs_genre  FOREIGN KEY (genre_id)  REFERENCES genres(id) ON DELETE SET NULL,
  CONSTRAINT chk_song_dur    CHECK (duration_seconds > 0),
  CONSTRAINT chk_song_plays  CHECK (play_count >= 0)
);`,
        note: 'FK to genres uses ON DELETE SET NULL — if a genre is removed, the song\'s genre_id becomes NULL rather than being deleted.'
      },
      {
        label: 'PLAYLISTS Table',
        sql: `CREATE TABLE playlists (
  id                     NUMBER        DEFAULT seq_playlists.NEXTVAL,
  name                   VARCHAR2(100) NOT NULL,
  description            VARCHAR2(300) DEFAULT NULL,
  user_id                NUMBER        NOT NULL,
  song_count             NUMBER        DEFAULT 0,
  total_duration_seconds NUMBER        DEFAULT 0,
  created_at             DATE          DEFAULT SYSDATE,
  CONSTRAINT pk_playlists         PRIMARY KEY (id),
  CONSTRAINT fk_playlists_user    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT chk_playlist_songs   CHECK (song_count >= 0 AND song_count <= 20),
  CONSTRAINT chk_playlist_dur     CHECK (total_duration_seconds >= 0)
);`,
        note: 'CHECK constraint enforces the 20-song limit directly at the database level. song_count is maintained by AFTER INSERT/DELETE triggers.'
      },
      {
        label: 'PLAYLIST_SONGS Table',
        sql: `CREATE TABLE playlist_songs (
  playlist_id NUMBER NOT NULL,
  song_id     NUMBER NOT NULL,
  added_at    DATE   DEFAULT SYSDATE,
  CONSTRAINT pk_playlist_songs
    PRIMARY KEY (playlist_id, song_id),
  CONSTRAINT fk_ps_playlist
    FOREIGN KEY (playlist_id) REFERENCES playlists(id) ON DELETE CASCADE,
  CONSTRAINT fk_ps_song
    FOREIGN KEY (song_id) REFERENCES songs(id) ON DELETE CASCADE
);`,
        note: 'Composite Primary Key (playlist_id, song_id) enforces uniqueness — a song can only appear once per playlist. This is a classic many-to-many junction table.'
      },
      {
        label: 'AUDIT_LOG Table',
        sql: `CREATE TABLE audit_log (
  id           NUMBER         DEFAULT seq_audit.NEXTVAL,
  action_type  VARCHAR2(50)   NOT NULL,
  table_name   VARCHAR2(50)   NOT NULL,
  details      VARCHAR2(500),
  executed_by  VARCHAR2(100),
  created_at   TIMESTAMP      DEFAULT SYSTIMESTAMP,
  CONSTRAINT pk_audit PRIMARY KEY (id)
);`,
        note: 'TIMESTAMP stores date + time with fractional seconds. SYSTIMESTAMP is Oracle\'s equivalent of CURRENT_TIMESTAMP with time zone.'
      }
    ]
  },
  {
    title: 'Section 1: INSERT Records (5+ per table)',
    color: '#a855f7',
    queries: [
      {
        label: 'Insert Genres',
        sql: `INSERT ALL
  INTO genres (name, description) VALUES ('Electronic',   'Electronic and synthesizer-based music')
  INTO genres (name, description) VALUES ('Pop/R&B',      'Popular music blending pop and rhythm and blues')
  INTO genres (name, description) VALUES ('Soundtrack',   'Cinematic film and TV score compositions')
  INTO genres (name, description) VALUES ('Lo-Fi Chill',  'Low-fidelity relaxing ambient music')
  INTO genres (name, description) VALUES ('Synthwave',    'Retro 80s-inspired synth-driven electronic music')
  INTO genres (name, description) VALUES ('Disco/Funk',   'Groovy dance music rooted in disco and funk')
  INTO genres (name, description) VALUES ('Orchestral',   'Large-scale classical orchestral compositions')
SELECT 1 FROM DUAL;`,
        note: 'Oracle INSERT ALL inserts multiple rows in a single statement. SELECT FROM DUAL is required syntax — DUAL is Oracle\'s built-in dummy table.'
      },
      {
        label: 'Insert Users',
        sql: `INSERT ALL
  INTO users (username, email, status)
    VALUES ('python_papi', 'papi@python.io', 'Active')
  INTO users (username, email, status)
    VALUES ('dj_nugget', 'nugget@rdbms.org', 'Active')
  INTO users (username, email, status)
    VALUES ('synth_wave_fan', 'synth@retro.net', 'Active')
  INTO users (username, email, status)
    VALUES ('bass_queen', 'bassqueen@zera.music', 'Active')
  INTO users (username, email, status)
    VALUES ('lo_fi_lover', 'lofi@zera.music', 'Inactive')
SELECT 1 FROM DUAL;`,
        note: '5 user records with valid status values matching the CHECK constraint. Status must be one of: Active, Inactive, Deactivated.'
      },
      {
        label: 'Insert Artists',
        sql: `INSERT ALL
  INTO artists (name, genre, bio)
    VALUES ('Daft Punk', 'Electronic',
            'Legendary French electronic music duo active from 1993 to 2021.')
  INTO artists (name, genre, bio)
    VALUES ('The Weeknd', 'Pop/R&B',
            'Canadian singer-songwriter known for dark lyricism and sonic versatility.')
  INTO artists (name, genre, bio)
    VALUES ('Hans Zimmer', 'Soundtrack',
            'Academy Award-winning German film score composer and music producer.')
  INTO artists (name, genre, bio)
    VALUES ('Lofi Girl', 'Lo-Fi Chill',
            'Curator and pioneer of the lofi hip hop study beats movement.')
  INTO artists (name, genre, bio)
    VALUES ('Kavinsky', 'Synthwave',
            'French synthwave artist drawing inspiration from 80s movie soundtracks.')
SELECT 1 FROM DUAL;`,
        note: 'All 5 required artist records. Each artist maps to a genre string and has a bio exceeding the minimum length constraint.'
      },
      {
        label: 'Insert Albums',
        sql: `INSERT ALL
  INTO albums (title, artist_id, release_year)
    VALUES ('Random Access Memories', 1, 2013)
  INTO albums (title, artist_id, release_year)
    VALUES ('After Hours', 2, 2020)
  INTO albums (title, artist_id, release_year)
    VALUES ('Interstellar OST', 3, 2014)
  INTO albums (title, artist_id, release_year)
    VALUES ('Chillhop Sessions', 4, 2021)
  INTO albums (title, artist_id, release_year)
    VALUES ('Outrun', 5, 2013)
SELECT 1 FROM DUAL;`,
        note: '5 album records referencing artist_id FK. The CHECK constraint ensures release_year is between 1900 and 2100.'
      },
      {
        label: 'Insert Songs',
        sql: `INSERT ALL
  INTO songs (title, album_id, genre_id, duration_seconds, play_count)
    VALUES ('Blinding Lights', 2, 5, 200, 250000)
  INTO songs (title, album_id, genre_id, duration_seconds, play_count)
    VALUES ('Save Your Tears', 2, 2, 215, 185000)
  INTO songs (title, album_id, genre_id, duration_seconds, play_count)
    VALUES ('Get Lucky', 1, 6, 369, 142000)
  INTO songs (title, album_id, genre_id, duration_seconds, play_count)
    VALUES ('Cornfield Chase', 3, 3, 126, 75000)
  INTO songs (title, album_id, genre_id, duration_seconds, play_count)
    VALUES ('No Time for Caution', 3, 7, 242, 62000)
  INTO songs (title, album_id, genre_id, duration_seconds, play_count)
    VALUES ('Morning Coffee', 4, 4, 180, 220000)
  INTO songs (title, album_id, genre_id, duration_seconds, play_count)
    VALUES ('Nightcall', 5, 5, 258, 130000)
SELECT 1 FROM DUAL;`,
        note: 'Songs reference both album_id and genre_id as FKs. If genre is deleted, genre_id becomes NULL (ON DELETE SET NULL). duration_seconds must be > 0.'
      }
    ]
  },
  {
    title: 'Section 2: SQL Queries (10+)',
    color: '#22c55e',
    queries: [
      {
        label: 'Q1 — SELECT with WHERE',
        sql: `-- All active users with their join date
SELECT username, email, joined_at
FROM   users
WHERE  status = 'Active'
ORDER  BY joined_at DESC;`,
        note: 'Basic SELECT with WHERE filter and ORDER BY. DATE comparison works directly in Oracle without CAST.'
      },
      {
        label: 'Q2 — ORDER BY + ROWNUM (Oracle LIMIT)',
        sql: `-- Top 5 most-played songs (Oracle uses ROWNUM or FETCH FIRST)
SELECT title, play_count
FROM   songs
WHERE  ROWNUM <= 5
ORDER  BY play_count DESC;

-- Modern Oracle 12c+ syntax:
SELECT title, play_count
FROM   songs
ORDER  BY play_count DESC
FETCH  FIRST 5 ROWS ONLY;`,
        note: 'Oracle does not support LIMIT. Use ROWNUM (legacy) or FETCH FIRST n ROWS ONLY (12c+). Both are valid Oracle syntax.'
      },
      {
        label: 'Q3 — GROUP BY + COUNT',
        sql: `-- Number of songs per album
SELECT   al.title AS album_name,
         COUNT(s.id) AS total_songs,
         SUM(s.duration_seconds) AS total_duration_secs
FROM     albums al
LEFT JOIN songs s ON s.album_id = al.id
GROUP BY al.title
ORDER BY total_songs DESC;`,
        note: 'LEFT JOIN ensures albums with no songs are included. GROUP BY + COUNT aggregates per album. Aggregate functions: COUNT, SUM.'
      },
      {
        label: 'Q4 — HAVING Clause',
        sql: `-- Genres with more than 1 song
SELECT   g.name AS genre_name,
         COUNT(s.id) AS song_count,
         AVG(s.duration_seconds) AS avg_duration
FROM     genres g
JOIN     songs s ON s.genre_id = g.id
GROUP BY g.name
HAVING   COUNT(s.id) > 1
ORDER BY song_count DESC;`,
        note: 'HAVING filters after GROUP BY (unlike WHERE which filters rows). Used with aggregate functions like COUNT, AVG, SUM.'
      },
      {
        label: 'Q5 — INNER JOIN (3 tables)',
        sql: `-- Full track listing: song → album → artist
SELECT s.title       AS song_title,
       al.title      AS album_title,
       ar.name       AS artist_name,
       s.duration_seconds,
       s.play_count
FROM   songs    s
JOIN   albums   al ON s.album_id  = al.id
JOIN   artists  ar ON al.artist_id = ar.id
ORDER  BY s.play_count DESC;`,
        note: '3-table JOIN chains: songs → albums → artists. Produces a denormalized view of the complete track catalog.'
      },
      {
        label: 'Q6 — LEFT OUTER JOIN',
        sql: `-- Artists and their album count (include artists with no albums)
SELECT   ar.name           AS artist_name,
         COUNT(al.id)      AS album_count,
         SUM(s.play_count) AS total_plays
FROM     artists ar
LEFT JOIN albums al ON al.artist_id = ar.id
LEFT JOIN songs  s  ON s.album_id   = al.id
GROUP BY ar.name
ORDER BY total_plays DESC NULLS LAST;`,
        note: 'LEFT JOIN preserves all artists even with no albums or songs. NULLS LAST prevents NULL totals from sorting to the top.'
      },
      {
        label: 'Q7 — Nested Subquery (IN)',
        sql: `-- Songs that belong to The Weeknd's albums
SELECT s.title, s.duration_seconds, s.play_count
FROM   songs s
WHERE  s.album_id IN (
  SELECT al.id
  FROM   albums al
  JOIN   artists ar ON al.artist_id = ar.id
  WHERE  ar.name = 'The Weeknd'
)
ORDER BY s.play_count DESC;`,
        note: 'Correlated subquery using IN. The inner SELECT returns album IDs for The Weeknd; the outer query filters songs by those IDs.'
      },
      {
        label: 'Q8 — Aggregate Functions',
        sql: `-- Library statistics: COUNT, SUM, AVG, MAX, MIN
SELECT
  COUNT(*)                        AS total_songs,
  SUM(duration_seconds)           AS total_lib_secs,
  ROUND(AVG(duration_seconds), 2) AS avg_duration,
  MAX(play_count)                 AS max_plays,
  MIN(play_count)                 AS min_plays,
  SUM(play_count)                 AS total_plays
FROM songs;`,
        note: 'All five Oracle aggregate functions: COUNT, SUM, AVG, MAX, MIN. ROUND(value, decimal_places) trims float precision.'
      },
      {
        label: 'Q9 — EXISTS Subquery',
        sql: `-- Playlists that have at least one song
SELECT p.name, p.song_count, p.total_duration_seconds
FROM   playlists p
WHERE  EXISTS (
  SELECT 1 FROM playlist_songs ps
  WHERE  ps.playlist_id = p.id
)
ORDER BY p.song_count DESC;`,
        note: 'EXISTS is more efficient than IN for existence checks — it short-circuits after the first match. The inner SELECT 1 is a common EXISTS pattern.'
      },
      {
        label: 'Q10 — Complex: Most Played Artist',
        sql: `-- Most played artist (complex query)
SELECT   ar.name                AS artist_name,
         COUNT(DISTINCT s.id)  AS song_count,
         SUM(s.play_count)     AS total_streams,
         ROUND(SUM(s.play_count) / 1000000, 2) AS streams_millions
FROM     artists ar
JOIN     albums  al ON al.artist_id = ar.id
JOIN     songs   s  ON s.album_id   = al.id
GROUP BY ar.name
ORDER BY total_streams DESC
FETCH FIRST 1 ROW ONLY;`,
        note: 'Distinct count of songs per artist. Division + ROUND converts raw play_count to millions for readability. FETCH FIRST 1 ROW ONLY returns the #1 artist.'
      },
      {
        label: 'Q11 — Complex: Playlist Duration Report',
        sql: `-- Full playlist duration calculation with user info
SELECT
  p.name                                      AS playlist_name,
  u.username                                  AS owner,
  p.song_count,
  p.total_duration_seconds,
  TRUNC(p.total_duration_seconds / 3600)      AS hours,
  TRUNC(MOD(p.total_duration_seconds,3600)/60) AS minutes,
  MOD(p.total_duration_seconds, 60)           AS seconds
FROM   playlists p
JOIN   users u ON p.user_id = u.id
ORDER  BY p.total_duration_seconds DESC;`,
        note: 'Converts raw seconds into HH:MM:SS using Oracle TRUNC and MOD functions. Joins playlists to users to show ownership.'
      }
    ]
  },
  {
    title: 'Section 3: View Definitions (2 Views)',
    color: '#f59e0b',
    queries: [
      {
        label: 'VIEW 1 — vw_trending_tracks',
        sql: `CREATE OR REPLACE VIEW vw_trending_tracks AS
SELECT
  s.id               AS song_id,
  s.title            AS song_title,
  ar.name            AS artist_name,
  al.title           AS album_title,
  g.name             AS genre_name,
  s.duration_seconds,
  s.play_count
FROM   songs    s
JOIN   albums   al ON s.album_id   = al.id
JOIN   artists  ar ON al.artist_id = ar.id
LEFT JOIN genres g ON s.genre_id   = g.id
ORDER  BY s.play_count DESC;

-- Query the view:
SELECT * FROM vw_trending_tracks WHERE ROWNUM <= 10;`,
        note: 'CREATE OR REPLACE VIEW avoids the need to DROP first. Views are virtual tables — no data is stored. SELECT * FROM vw_trending_tracks queries it like a real table.'
      },
      {
        label: 'VIEW 2 — vw_playlist_directory',
        sql: `CREATE OR REPLACE VIEW vw_playlist_directory AS
SELECT
  p.id                                          AS playlist_id,
  p.name                                        AS playlist_name,
  p.description,
  u.username                                    AS owner_username,
  p.song_count,
  p.total_duration_seconds,
  TRUNC(p.total_duration_seconds / 60)          AS duration_minutes,
  TO_CHAR(p.created_at, 'DD-MON-YYYY')          AS created_date
FROM   playlists p
JOIN   users     u ON p.user_id = u.id;

-- Query the view:
SELECT * FROM vw_playlist_directory ORDER BY song_count DESC;`,
        note: 'TO_CHAR(date, format) formats dates in Oracle. TRUNC divides and truncates to integer. The view joins playlists to their owners.'
      }
    ]
  },
  {
    title: 'Section 4: Triggers (BEFORE + AFTER)',
    color: '#ef4444',
    queries: [
      {
        label: 'BEFORE INSERT Trigger — Prevent Duplicates',
        sql: `-- BEFORE trigger: Validate BEFORE the insert happens
-- Raises an error if the song already exists in the playlist
CREATE OR REPLACE TRIGGER trg_before_playlist_song_insert
BEFORE INSERT ON playlist_songs
FOR EACH ROW
DECLARE
  v_count NUMBER;
BEGIN
  -- Check if song already exists in this playlist
  SELECT COUNT(*) INTO v_count
  FROM   playlist_songs
  WHERE  playlist_id = :NEW.playlist_id
    AND  song_id     = :NEW.song_id;

  IF v_count > 0 THEN
    RAISE_APPLICATION_ERROR(
      -20010,
      'Duplicate entry: Song ID ' || :NEW.song_id ||
      ' already exists in Playlist ID ' || :NEW.playlist_id
    );
  END IF;
END;

-- Test: Try inserting a duplicate (this will raise ORA-20010)
INSERT INTO playlist_songs (playlist_id, song_id) VALUES (1, 1);
INSERT INTO playlist_songs (playlist_id, song_id) VALUES (1, 1); -- ERROR!`,
        note: 'BEFORE triggers fire before the DML operation. :NEW holds the about-to-be-inserted values. RAISE_APPLICATION_ERROR with code -20000 to -20999 is Oracle\'s custom error mechanism — equivalent to SIGNAL SQLSTATE in MySQL.'
      },
      {
        label: 'AFTER INSERT Trigger — Update Playlist Stats',
        sql: `-- AFTER trigger: Update denormalized counts AFTER insert
CREATE OR REPLACE TRIGGER trg_after_playlist_song_insert
AFTER INSERT ON playlist_songs
FOR EACH ROW
BEGIN
  -- Increment song_count and total_duration on the playlist
  UPDATE playlists
  SET
    song_count             = song_count + 1,
    total_duration_seconds = total_duration_seconds + (
      SELECT duration_seconds FROM songs WHERE id = :NEW.song_id
    )
  WHERE id = :NEW.playlist_id;

  -- Write to audit log
  INSERT INTO audit_log (action_type, table_name, details, executed_by, created_at)
  VALUES (
    'INSERT_SONG',
    'playlist_songs',
    'Song ID ' || :NEW.song_id || ' added to Playlist ID ' || :NEW.playlist_id,
    'ORACLE_TRIGGER',
    SYSTIMESTAMP
  );
END;`,
        note: 'AFTER triggers fire after the row is committed to the table. :NEW references the newly inserted row. SYSTIMESTAMP is Oracle\'s equivalent of NOW() with timezone.'
      },
      {
        label: 'AFTER DELETE Trigger — Decrement Playlist Stats',
        sql: `-- AFTER DELETE trigger: Mirror of the INSERT trigger
CREATE OR REPLACE TRIGGER trg_after_playlist_song_delete
AFTER DELETE ON playlist_songs
FOR EACH ROW
BEGIN
  UPDATE playlists
  SET
    song_count             = song_count - 1,
    total_duration_seconds = total_duration_seconds - (
      SELECT duration_seconds FROM songs WHERE id = :OLD.song_id
    )
  WHERE id = :OLD.playlist_id;

  INSERT INTO audit_log (action_type, table_name, details, executed_by, created_at)
  VALUES (
    'DELETE_SONG',
    'playlist_songs',
    'Song ID ' || :OLD.song_id || ' removed from Playlist ID ' || :OLD.playlist_id,
    'ORACLE_TRIGGER',
    SYSTIMESTAMP
  );
END;

-- Verify trigger output:
SELECT action_type, details, created_at
FROM   audit_log
ORDER  BY created_at DESC
FETCH  FIRST 5 ROWS ONLY;`,
        note: ':OLD references the deleted row\'s values (only available in DELETE/UPDATE triggers). The audit_log records every change for traceability.'
      }
    ]
  },
  {
    title: 'Section 5: Stored Procedures (2)',
    color: '#8b5cf6',
    queries: [
      {
        label: 'PROCEDURE 1 — sp_add_song_safely',
        sql: `-- Stored Procedure: Validates all constraints then inserts atomically
CREATE OR REPLACE PROCEDURE sp_add_song_safely (
  p_playlist_id IN NUMBER,
  p_song_id     IN NUMBER
)
IS
  v_exists      NUMBER;
  v_song_count  NUMBER;
BEGIN
  -- 1. Verify playlist exists
  SELECT COUNT(*) INTO v_exists
  FROM playlists WHERE id = p_playlist_id;
  IF v_exists = 0 THEN
    RAISE_APPLICATION_ERROR(-20001, 'Playlist ID ' || p_playlist_id || ' not found.');
  END IF;

  -- 2. Verify song exists
  SELECT COUNT(*) INTO v_exists
  FROM songs WHERE id = p_song_id;
  IF v_exists = 0 THEN
    RAISE_APPLICATION_ERROR(-20002, 'Song ID ' || p_song_id || ' not found.');
  END IF;

  -- 3. Check playlist capacity (max 20)
  SELECT song_count INTO v_song_count
  FROM playlists WHERE id = p_playlist_id;
  IF v_song_count >= 20 THEN
    RAISE_APPLICATION_ERROR(-20003, 'Playlist is full (max 20 songs).');
  END IF;

  -- 4. Insert (BEFORE trigger also checks for duplicates)
  INSERT INTO playlist_songs (playlist_id, song_id, added_at)
  VALUES (p_playlist_id, p_song_id, SYSDATE);

  COMMIT;
EXCEPTION
  WHEN OTHERS THEN
    ROLLBACK;
    RAISE;  -- Re-raise so caller sees the error
END sp_add_song_safely;

-- Execute the procedure:
BEGIN
  sp_add_song_safely(1, 3);  -- Add song 3 to playlist 1
END;`,
        note: 'Oracle stored procedures use IS/AS instead of BEGIN directly. RAISE_APPLICATION_ERROR raises custom ORA-20xxx errors. EXCEPTION WHEN OTHERS catches all exceptions for ROLLBACK. Procedure calls use BEGIN...END anonymous blocks.'
      },
      {
        label: 'PROCEDURE 2 — sp_merge_playlists',
        sql: `-- Stored Procedure: Merge source playlist songs into destination
CREATE OR REPLACE PROCEDURE sp_merge_playlists (
  p_source_id IN NUMBER,
  p_dest_id   IN NUMBER
)
IS
  v_added   NUMBER := 0;
  v_skipped NUMBER := 0;
  CURSOR c_source_songs IS
    SELECT song_id FROM playlist_songs
    WHERE  playlist_id = p_source_id;
  v_song playlist_songs.song_id%TYPE;
BEGIN
  IF p_source_id = p_dest_id THEN
    RAISE_APPLICATION_ERROR(-20010, 'Source and destination must differ.');
  END IF;

  OPEN c_source_songs;
  LOOP
    FETCH c_source_songs INTO v_song;
    EXIT WHEN c_source_songs%NOTFOUND;

    BEGIN
      sp_add_song_safely(p_dest_id, v_song);
      v_added := v_added + 1;
    EXCEPTION
      WHEN OTHERS THEN
        v_skipped := v_skipped + 1;  -- Skip duplicates / full playlist
    END;
  END LOOP;
  CLOSE c_source_songs;

  DBMS_OUTPUT.PUT_LINE('Merge complete: ' || v_added || ' added, '
                       || v_skipped || ' skipped.');
  COMMIT;
EXCEPTION
  WHEN OTHERS THEN
    ROLLBACK;
    RAISE;
END sp_merge_playlists;

-- Execute:
BEGIN
  sp_merge_playlists(1, 2);  -- Merge playlist 1 into playlist 2
END;`,
        note: 'Uses a CURSOR to iterate source songs. CURSOR syntax: DECLARE → OPEN → FETCH LOOP → EXIT WHEN %NOTFOUND → CLOSE. %TYPE references a column\'s datatype dynamically. DBMS_OUTPUT.PUT_LINE is Oracle\'s equivalent of print/console.log.'
      }
    ]
  },
  {
    title: 'Section 6: Transactions with SAVEPOINT',
    color: '#06b6d4',
    queries: [
      {
        label: 'TX 1 — Playlist Creation (SAVEPOINT demo)',
        sql: `-- Transaction: Create playlist and batch-add songs with SAVEPOINT
DECLARE
  v_playlist_id NUMBER;
  v_songs       SYS.ODCINUMBERLIST := SYS.ODCINUMBERLIST(1, 3, 5, 7);
BEGIN
  -- Step 1: Create the playlist
  INSERT INTO playlists (name, description, user_id)
  VALUES ('My Chill Mix', 'Weekend lofi session', 1)
  RETURNING id INTO v_playlist_id;

  SAVEPOINT after_playlist_created;

  -- Step 2: Add songs one by one
  FOR i IN 1 .. v_songs.COUNT LOOP
    BEGIN
      sp_add_song_safely(v_playlist_id, v_songs(i));
    EXCEPTION
      WHEN OTHERS THEN
        -- Roll back only to savepoint, keep playlist
        ROLLBACK TO after_playlist_created;
        DBMS_OUTPUT.PUT_LINE('Failed at song ' || v_songs(i) || '. Rolled back to savepoint.');
        RAISE;
    END;
  END LOOP;

  COMMIT;
  DBMS_OUTPUT.PUT_LINE('Playlist ID ' || v_playlist_id || ' created successfully.');
EXCEPTION
  WHEN OTHERS THEN
    ROLLBACK;  -- Full rollback if even the playlist failed
    RAISE;
END;`,
        note: 'SAVEPOINT marks a partial rollback point. ROLLBACK TO savepoint_name undoes work back to that point without losing earlier changes. RETURNING id INTO captures the new row\'s ID. SYS.ODCINUMBERLIST is Oracle\'s array type for storing number collections.'
      },
      {
        label: 'TX 2 — User Deactivation (ROLLBACK scenario)',
        sql: `-- Transaction: Deactivate user with cascading cleanup
-- Toggle the WHERE 1=2 to 1=1 to simulate rollback failure
DECLARE
  v_user_id NUMBER := 3;
BEGIN
  -- Step 1: Deactivate the user account
  UPDATE users SET status = 'Deactivated' WHERE id = v_user_id;

  SAVEPOINT user_deactivated;

  -- Step 2: Remove songs from all their playlists
  DELETE FROM playlist_songs
  WHERE playlist_id IN (
    SELECT id FROM playlists WHERE user_id = v_user_id
  );

  SAVEPOINT songs_removed;

  -- Step 3: Delete all their playlists
  DELETE FROM playlists WHERE user_id = v_user_id;

  -- Step 4: Simulate a failure condition (change WHERE 1=1 to trigger)
  -- If this raises an error, roll back to songs_removed savepoint
  UPDATE users
  SET    status = 'InvalidStatus'  -- Violates CHECK constraint!
  WHERE  1 = 2;                    -- Change to 1=1 to trigger ROLLBACK

  COMMIT;
  DBMS_OUTPUT.PUT_LINE('User ' || v_user_id || ' deactivated. All playlists purged.');
EXCEPTION
  WHEN OTHERS THEN
    ROLLBACK TO user_deactivated;  -- Undo song/playlist deletes
    -- Or full ROLLBACK; to undo everything including deactivation
    DBMS_OUTPUT.PUT_LINE('Transaction failed. Rolled back to savepoint.');
    RAISE;
END;`,
        note: 'Multiple SAVEPOINTs allow granular rollback. ROLLBACK TO user_deactivated keeps the status update but reverts the deletes. ROLLBACK with no savepoint undoes everything back to the last COMMIT.'
      }
    ]
  },
  {
    title: 'Section 7: Advanced Concepts',
    color: '#10b981',
    queries: [
      {
        label: 'SEQUENCES — Usage with NEXTVAL / CURRVAL',
        sql: `-- Sequences generate unique incrementing numbers
CREATE SEQUENCE seq_demo
  START WITH 100
  INCREMENT BY 5
  MAXVALUE 9999
  MINVALUE 1
  NOCYCLE
  CACHE 20;

-- Use NEXTVAL to get next value (advances the sequence)
SELECT seq_demo.NEXTVAL FROM DUAL;  -- Returns 100
SELECT seq_demo.NEXTVAL FROM DUAL;  -- Returns 105
SELECT seq_demo.NEXTVAL FROM DUAL;  -- Returns 110

-- CURRVAL returns current value (same session only)
SELECT seq_demo.CURRVAL FROM DUAL;  -- Returns 110

-- Use in INSERT:
INSERT INTO genres (id, name) VALUES (seq_genres.NEXTVAL, 'Jazz');

-- Check all sequences:
SELECT sequence_name, last_number, increment_by
FROM   user_sequences
ORDER  BY sequence_name;`,
        note: 'NEXTVAL advances and returns the next number. CURRVAL returns the current without advancing (only usable after NEXTVAL in same session). CACHE 20 pre-allocates 20 values in memory for performance.'
      },
      {
        label: 'INDEXES — Create & Verify',
        sql: `-- Indexes speed up SELECT queries on frequently filtered columns

-- B-Tree index on songs.play_count (for ORDER BY play_count queries)
CREATE INDEX idx_songs_play_count
ON songs (play_count DESC);

-- B-Tree index on audit_log.created_at (for time-range queries)
CREATE INDEX idx_audit_created
ON audit_log (created_at DESC);

-- Composite index: frequently joined columns
CREATE INDEX idx_playlist_songs_comp
ON playlist_songs (playlist_id, song_id);

-- Unique index (alternative to UNIQUE constraint)
CREATE UNIQUE INDEX idx_users_email_uniq
ON users (email);

-- Verify indexes:
SELECT index_name, table_name, uniqueness, status
FROM   user_indexes
WHERE  table_name IN ('SONGS', 'AUDIT_LOG', 'PLAYLIST_SONGS', 'USERS')
ORDER  BY table_name, index_name;`,
        note: 'Indexes are B-Tree by default in Oracle. Composite indexes are useful when multiple columns appear together in WHERE/JOIN. The query planner chooses whether to use an index automatically.'
      },
      {
        label: 'CURSORS — Explicit Cursor',
        sql: `-- Cursors iterate over multi-row result sets
DECLARE
  CURSOR c_top_songs IS
    SELECT s.title, ar.name AS artist, s.play_count
    FROM   songs s
    JOIN   albums  al ON s.album_id   = al.id
    JOIN   artists ar ON al.artist_id = ar.id
    ORDER  BY s.play_count DESC;

  v_title      songs.title%TYPE;
  v_artist     artists.name%TYPE;
  v_plays      songs.play_count%TYPE;
  v_rank       NUMBER := 0;
BEGIN
  OPEN c_top_songs;
  LOOP
    FETCH c_top_songs INTO v_title, v_artist, v_plays;
    EXIT WHEN c_top_songs%NOTFOUND;

    v_rank := v_rank + 1;
    DBMS_OUTPUT.PUT_LINE(
      v_rank || '. ' || v_title || ' — ' || v_artist ||
      ' (' || v_plays || ' plays)'
    );
    EXIT WHEN v_rank >= 5;  -- Only top 5
  END LOOP;
  CLOSE c_top_songs;
END;`,
        note: 'Cursor lifecycle: DECLARE → OPEN → FETCH in LOOP → EXIT WHEN %NOTFOUND → CLOSE. %TYPE anchors variable type to the actual column type, so schema changes propagate automatically.'
      },
      {
        label: 'FUNCTIONS — Oracle Stored Function',
        sql: `-- Function: Returns formatted playlist duration as HH:MM:SS
CREATE OR REPLACE FUNCTION fn_format_duration (
  p_seconds IN NUMBER
) RETURN VARCHAR2
IS
  v_hours   NUMBER;
  v_minutes NUMBER;
  v_secs    NUMBER;
BEGIN
  v_hours   := TRUNC(p_seconds / 3600);
  v_minutes := TRUNC(MOD(p_seconds, 3600) / 60);
  v_secs    := MOD(p_seconds, 60);

  RETURN LPAD(v_hours, 2, '0') || ':' ||
         LPAD(v_minutes, 2, '0') || ':' ||
         LPAD(v_secs, 2, '0');
END fn_format_duration;

-- Use the function in a query:
SELECT p.name,
       p.total_duration_seconds,
       fn_format_duration(p.total_duration_seconds) AS formatted_duration
FROM   playlists p
ORDER  BY p.total_duration_seconds DESC;`,
        note: 'Functions RETURN a value (unlike procedures). LPAD pads left with zeros to create HH:MM:SS format. MOD returns remainder (Oracle\'s modulo operator). Functions can be used inline in SELECT.'
      },
      {
        label: 'SYNONYMS — Alias for Objects',
        sql: `-- Synonyms create alternate names for tables / views / procedures
-- Useful for schema abstraction and cross-schema access

-- Public synonym (accessible to all users):
CREATE PUBLIC SYNONYM trending FOR vw_trending_tracks;
CREATE PUBLIC SYNONYM directory FOR vw_playlist_directory;

-- Private synonym (current user only):
CREATE SYNONYM tracks FOR songs;
CREATE SYNONYM libs   FOR playlists;

-- Use the synonym exactly like the original:
SELECT * FROM trending  FETCH FIRST 5 ROWS ONLY;
SELECT * FROM directory ORDER BY song_count DESC;
SELECT COUNT(*) FROM tracks;

-- Drop a synonym:
DROP SYNONYM tracks;

-- View all synonyms:
SELECT synonym_name, table_name, db_link
FROM   user_synonyms
ORDER  BY synonym_name;`,
        note: 'Synonyms are aliases — they add no data. PUBLIC synonyms are accessible database-wide; private synonyms are user-scoped. Commonly used in production to hide the real schema name from application code.'
      }
    ]
  },
  {
    title: 'Section 8: Report Generation',
    color: '#f97316',
    queries: [
      {
        label: 'REPORT 1 — User Playlist Report',
        sql: `-- User Playlist Report: Full breakdown per user
SELECT
  u.username,
  u.email,
  u.status,
  COUNT(DISTINCT p.id)                AS total_playlists,
  SUM(p.song_count)                   AS total_songs,
  SUM(p.total_duration_seconds)       AS total_secs,
  fn_format_duration(
    SUM(p.total_duration_seconds)
  )                                   AS total_duration,
  TO_CHAR(MIN(p.created_at),
    'DD-MON-YYYY')                    AS first_playlist,
  TO_CHAR(MAX(p.created_at),
    'DD-MON-YYYY')                    AS latest_playlist
FROM   users     u
LEFT JOIN playlists p ON p.user_id = u.id
GROUP BY u.username, u.email, u.status
ORDER BY total_songs DESC;`,
        note: 'Comprehensive per-user report. Uses fn_format_duration function, TO_CHAR for date formatting, and multiple aggregates (COUNT DISTINCT, SUM, MIN, MAX). LEFT JOIN includes users with no playlists.'
      },
      {
        label: 'REPORT 2 — Artist-wise Song Report',
        sql: `-- Artist-wise popularity report
SELECT
  ar.name                             AS artist_name,
  ar.genre,
  COUNT(DISTINCT al.id)               AS albums_count,
  COUNT(DISTINCT s.id)                AS songs_count,
  SUM(s.play_count)                   AS total_streams,
  TO_CHAR(SUM(s.play_count)/1000000,
    '999,990.00')                     AS streams_M,
  MAX(s.play_count)                   AS top_track_plays,
  (SELECT s2.title FROM songs s2
   JOIN albums al2 ON s2.album_id = al2.id
   WHERE al2.artist_id = ar.id
   ORDER BY s2.play_count DESC
   FETCH FIRST 1 ROW ONLY)           AS top_track_title
FROM   artists ar
JOIN   albums  al ON al.artist_id = ar.id
JOIN   songs   s  ON s.album_id   = al.id
GROUP BY ar.name, ar.genre, ar.id
ORDER BY total_streams DESC;`,
        note: 'Correlated scalar subquery in SELECT fetches the top track title per artist. TO_CHAR with format mask adds thousands separator and decimal. COUNT DISTINCT prevents double-counting albums/songs.'
      },
      {
        label: 'REPORT 3 — Genre Popularity Report',
        sql: `-- Genre Popularity Report
SELECT
  g.name                              AS genre_name,
  COUNT(DISTINCT s.id)                AS song_count,
  SUM(s.play_count)                   AS total_streams,
  ROUND(AVG(s.play_count))            AS avg_streams_per_song,
  ROUND(AVG(s.duration_seconds))      AS avg_duration_secs,
  fn_format_duration(
    ROUND(AVG(s.duration_seconds))
  )                                   AS avg_duration,
  ROUND(100 * SUM(s.play_count) /
    (SELECT SUM(play_count) FROM songs), 2)
                                      AS pct_of_all_streams
FROM   genres  g
JOIN   songs   s ON s.genre_id = g.id
GROUP BY g.name
ORDER BY total_streams DESC;`,
        note: 'Scalar subquery in the SELECT computes total streams across all songs to calculate each genre\'s percentage share. ROUND avoids floating point noise. Demonstrates both aggregate and analytical computation in a single query.'
      }
    ]
  }
];

function CodeLine({ line }: { line: string }) {
  const KW = new Set(['SELECT','FROM','WHERE','INSERT','INTO','VALUES','UPDATE','SET','DELETE',
    'CREATE','OR','REPLACE','VIEW','TABLE','TRIGGER','PROCEDURE','FUNCTION','SYNONYM',
    'BEGIN','END','COMMIT','ROLLBACK','SAVEPOINT','DECLARE','IF','THEN','ELSIF','ELSE',
    'JOIN','LEFT','RIGHT','INNER','OUTER','ON','ORDER','BY','GROUP','HAVING','FETCH','FIRST',
    'ROWS','ONLY','FOR','EACH','ROW','AFTER','BEFORE','IN','IS','NOT','NULL','UNIQUE',
    'PRIMARY','FOREIGN','KEY','REFERENCES','CONSTRAINT','CHECK','DEFAULT','INDEX',
    'SEQUENCE','CURSOR','OPEN','LOOP','EXIT','WHEN','FETCH','CLOSE','RETURN','RAISE',
    'EXCEPTION','OTHERS','NUMBER','VARCHAR2','DATE','TIMESTAMP','SYSDATE','SYSTIMESTAMP',
    'NEXTVAL','CURRVAL','DUAL','NOCACHE','NOCYCLE','CACHE','INCREMENT','START','MAXVALUE',
    'MINVALUE','ALL','AND','AS','DISTINCT','COUNT','SUM','AVG','MAX','MIN','ROUND',
    'TRUNC','MOD','LPAD','TO_CHAR','DBMS_OUTPUT','PUT_LINE','PUBLIC','ROLLBACK',
    'RETURNING']);

  const trimmed = line.trimStart();
  if (trimmed.startsWith('--')) {
    return <span style={{ color: '#6b8a9a', fontStyle: 'italic' }}>{line}{'\n'}</span>;
  }
  if (trimmed.startsWith("'") || (trimmed.startsWith("'") && trimmed.endsWith("'"))) {
    return <span style={{ color: '#98c379' }}>{line}{'\n'}</span>;
  }
  const tokens = line.split(/(\s+|[();,||]|'[^']*'|-?\d+\.?\d*)/);
  return (
    <span>
      {tokens.map((tok, ti) => {
        const up = tok.trim().toUpperCase();
        if (KW.has(up)) return <span key={ti} style={{ color: '#569cd6', fontWeight: 600 }}>{tok}</span>;
        if (/^'[^']*'$/.test(tok)) return <span key={ti} style={{ color: '#98c379' }}>{tok}</span>;
        if (/^-?\d+\.?\d*$/.test(tok.trim()) && tok.trim()) return <span key={ti} style={{ color: '#b5cea8' }}>{tok}</span>;
        if (tok.startsWith(':')) return <span key={ti} style={{ color: '#dcdcaa' }}>{tok}</span>;
        return <span key={ti}>{tok}</span>;
      })}
      {'\n'}
    </span>
  );
}

export default function SQLAssignmentViewer() {
  const [expandedSection, setExpandedSection] = useState<number | null>(0);
  const [expandedQuery, setExpandedQuery] = useState<string | null>(null);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
        <FileCode size={18} style={{ color: 'var(--accent-cyan)', flexShrink: 0 }} />
        <h2 style={{ fontSize: '15px', fontWeight: 700, flex: 1 }}>Oracle SQL — Complete Assignment Reference</h2>
        <span style={{ fontSize: '10px', background: 'rgba(168,85,247,0.2)', color: '#a855f7', padding: '3px 8px', borderRadius: '20px', border: '1px solid rgba(168,85,247,0.3)', flexShrink: 0 }}>ORACLE 21c</span>
      </div>

      <div style={{ background: 'rgba(0,212,255,0.06)', border: '1px solid rgba(0,212,255,0.15)', borderRadius: '10px', padding: '12px 16px', display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
        <BookOpen size={14} style={{ color: 'var(--accent-cyan)', flexShrink: 0, marginTop: 1 }} />
        <div style={{ fontSize: '11px', color: 'var(--text-secondary)', lineHeight: 1.65 }}>
          Complete Oracle SQL implementation covering all DBMS lab requirements: schema design, sequences, 5+ inserts per table, 10+ queries (SELECT / JOIN / GROUP BY / HAVING / nested), 2 views, BEFORE + AFTER triggers, 2 stored procedures with cursors, transactions with SAVEPOINT / ROLLBACK, indexes, functions, and synonyms. Click any section to expand.
        </div>
      </div>

      {SECTIONS.map((section, si) => (
        <div key={si} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', overflow: 'hidden' }}>
          <button
            onClick={() => setExpandedSection(expandedSection === si ? null : si)}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              padding: '14px 18px',
              background: expandedSection === si ? 'rgba(0,0,0,0.2)' : 'none',
              border: 'none',
              cursor: 'pointer',
              borderBottom: expandedSection === si ? '1px solid rgba(255,255,255,0.06)' : 'none',
              textAlign: 'left'
            }}
          >
            <div style={{ width: '3px', height: '18px', borderRadius: '2px', background: section.color, flexShrink: 0 }} />
            <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', flex: 1 }}>{section.title}</span>
            <span style={{ fontSize: '10px', color: 'var(--text-muted)', marginRight: 4 }}>{section.queries.length} queries</span>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{expandedSection === si ? '▲' : '▼'}</span>
          </button>

          {expandedSection === si && (
            <div style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {section.queries.map((q, qi) => {
                const key = `${si}-${qi}`;
                const isOpen = expandedQuery === key;
                return (
                  <div key={qi} style={{ background: 'rgba(0,0,0,0.25)', borderRadius: '8px', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.06)' }}>
                    <button
                      onClick={() => setExpandedQuery(isOpen ? null : key)}
                      style={{
                        width: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '9px 14px',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        textAlign: 'left',
                        borderBottom: isOpen ? '1px solid rgba(255,255,255,0.06)' : 'none'
                      }}
                    >
                      <CheckCircle size={12} style={{ color: section.color, flexShrink: 0 }} />
                      <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '11px', color: section.color, flex: 1 }}>{q.label}</span>
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{isOpen ? '▲' : '▼'}</span>
                    </button>
                    {isOpen && (
                      <div style={{ padding: '12px' }}>
                        <pre style={{
                          fontFamily: 'JetBrains Mono, monospace',
                          fontSize: '11px',
                          lineHeight: 1.7,
                          background: 'rgba(0,0,0,0.4)',
                          border: '1px solid rgba(255,255,255,0.06)',
                          borderRadius: '7px',
                          padding: '14px',
                          margin: 0,
                          overflowX: 'auto',
                          color: '#d4d4d4',
                          whiteSpace: 'pre-wrap',
                          wordBreak: 'break-word'
                        }}>
                          {q.sql.split('\n').map((line, li) => (
                            <CodeLine key={li} line={line} />
                          ))}
                        </pre>
                        <div style={{
                          marginTop: '8px',
                          padding: '8px 12px',
                          background: 'rgba(255,255,255,0.02)',
                          borderRadius: '6px',
                          borderLeft: `3px solid ${section.color}`,
                          fontSize: '11px',
                          color: 'var(--text-secondary)',
                          lineHeight: 1.6
                        }}>
                          {q.note}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
