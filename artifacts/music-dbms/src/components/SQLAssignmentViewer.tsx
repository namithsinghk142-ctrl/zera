import React, { useState } from 'react';
import { FileCode, BookOpen, CheckCircle } from 'lucide-react';

const SECTIONS = [
  {
    title: 'Section 1: Seeding Mock Data',
    color: 'var(--accent-cyan)',
    queries: [
      {
        label: 'Insert Users',
        sql: `INSERT ALL
  INTO users (username, email, status) VALUES ('python_papi', 'papi@python.io', 'Active')
  INTO users (username, email, status) VALUES ('dj_nugget', 'nugget@rdbms.org', 'Active')
  INTO users (username, email, status) VALUES ('synth_wave_fan', 'synth@retro.net', 'Active')
SELECT 1 FROM DUAL;`,
        note: 'Oracle INSERT ALL seeds multiple rows in a single statement using SELECT FROM DUAL.'
      },
      {
        label: 'Insert Artists',
        sql: `INSERT ALL
  INTO artists (name, genre, bio) VALUES ('Daft Punk', 'Electronic', 'Legendary French electronic music duo...')
  INTO artists (name, genre, bio) VALUES ('The Weeknd', 'Pop/R&B', 'Canadian singer-songwriter...')
  INTO artists (name, genre, bio) VALUES ('Hans Zimmer', 'Soundtrack', 'Academy Award-winning German composer...')
SELECT 1 FROM DUAL;`,
        note: 'Seeds artist records with genre metadata via Oracle INSERT ALL.'
      },
      {
        label: 'Insert Songs',
        sql: `INSERT ALL
  INTO songs (title, album_id, duration_seconds, play_count, genre)
    VALUES ('Blinding Lights', 2, 200, 250000, 'Synthwave')
  INTO songs (title, album_id, duration_seconds, play_count, genre)
    VALUES ('Get Lucky', 1, 369, 142000, 'Disco/Funk')
  INTO songs (title, album_id, duration_seconds, play_count, genre)
    VALUES ('Nightcall', 5, 258, 130000, 'Synthwave')
SELECT 1 FROM DUAL;`,
        note: 'Songs linked to albums via album_id FK. Oracle uses INSERT ALL for multi-row inserts.'
      }
    ]
  },
  {
    title: 'Section 2: View Definitions',
    color: 'var(--accent-purple)',
    queries: [
      {
        label: 'vw_trending_tracks',
        sql: `CREATE OR REPLACE VIEW vw_trending_tracks AS
SELECT
  s.id          AS song_id,
  s.title       AS song_title,
  a.name        AS artist_name,
  al.title      AS album_title,
  s.duration_seconds,
  s.play_count,
  s.genre
FROM songs s
JOIN albums  al ON s.album_id  = al.id
JOIN artists a  ON al.artist_id = a.id
ORDER BY s.play_count DESC;`,
        note: 'CREATE OR REPLACE VIEW is Oracle syntax. Denormalized view joining songs → albums → artists, sorted by popularity.'
      },
      {
        label: 'vw_playlist_directory',
        sql: `CREATE OR REPLACE VIEW vw_playlist_directory AS
SELECT
  p.id          AS playlist_id,
  p.name        AS playlist_name,
  p.description,
  u.username    AS owner_name,
  p.song_count,
  p.total_duration_seconds,
  p.created_at
FROM playlists p
JOIN users u ON p.user_id = u.id;`,
        note: 'Joins playlists to their owners. song_count is maintained by Oracle triggers automatically.'
      }
    ]
  },
  {
    title: 'Section 3: Trigger Verifications',
    color: 'var(--accent-orange)',
    queries: [
      {
        label: 'AFTER INSERT Trigger',
        sql: `CREATE OR REPLACE TRIGGER fn_playlist_song_added
AFTER INSERT ON playlist_songs
FOR EACH ROW
BEGIN
  UPDATE playlists
  SET
    song_count = song_count + 1,
    total_duration_seconds = total_duration_seconds + (
      SELECT duration_seconds FROM songs WHERE id = :NEW.song_id
    )
  WHERE id = :NEW.playlist_id;

  INSERT INTO audit_log (action_type, table_name, details, executed_by, created_at)
  VALUES ('INSERT_SONG', 'playlist_songs',
          'Track ID ' || :NEW.song_id || ' added to Playlist ID ' || :NEW.playlist_id,
          'ORACLE_TRIGGER', SYSTIMESTAMP);
END;`,
        note: 'Oracle uses :NEW pseudo-record (not NEW.col). SYSTIMESTAMP replaces CURRENT_TIMESTAMP. Fires on every playlist_songs INSERT.'
      },
      {
        label: 'AFTER DELETE Trigger',
        sql: `CREATE OR REPLACE TRIGGER fn_playlist_song_removed
AFTER DELETE ON playlist_songs
FOR EACH ROW
BEGIN
  UPDATE playlists
  SET
    song_count = song_count - 1,
    total_duration_seconds = total_duration_seconds - (
      SELECT duration_seconds FROM songs WHERE id = :OLD.song_id
    )
  WHERE id = :OLD.playlist_id;

  INSERT INTO audit_log (action_type, table_name, details, executed_by, created_at)
  VALUES ('DELETE_SONG', 'playlist_songs',
          'Track ID ' || :OLD.song_id || ' removed from Playlist ID ' || :OLD.playlist_id,
          'ORACLE_TRIGGER', SYSTIMESTAMP);
END;`,
        note: 'Oracle uses :OLD pseudo-record for deleted row values. Mirror of the INSERT trigger — decrements counters and logs the removal.'
      }
    ]
  },
  {
    title: 'Section 4: Stored Procedures & Transactions',
    color: 'var(--accent-green)',
    queries: [
      {
        label: 'sp_add_song_safely',
        sql: `-- Stored Procedure: sp_add_song_safely
-- Validates all constraints before committing the insert.
CREATE OR REPLACE PROCEDURE sp_add_song_safely(
  p_playlist_id IN NUMBER,
  p_song_id     IN NUMBER
)
IS
  v_exists     NUMBER;
  v_song_count NUMBER;
BEGIN
  -- 1. Verify playlist exists
  SELECT COUNT(*) INTO v_exists FROM playlists WHERE id = p_playlist_id;
  IF v_exists = 0 THEN
    RAISE_APPLICATION_ERROR(-20001, 'Playlist not found.');
  END IF;

  -- 2. Check for duplicate
  SELECT COUNT(*) INTO v_exists
  FROM playlist_songs
  WHERE playlist_id = p_playlist_id AND song_id = p_song_id;
  IF v_exists > 0 THEN
    RAISE_APPLICATION_ERROR(-20002, 'Duplicate entry (Unique Constraint).');
  END IF;

  -- 3. Check song limit
  SELECT song_count INTO v_song_count FROM playlists WHERE id = p_playlist_id;
  IF v_song_count >= 20 THEN
    RAISE_APPLICATION_ERROR(-20003, 'Playlist full (max 20 songs).');
  END IF;

  INSERT INTO playlist_songs (playlist_id, song_id, added_at)
  VALUES (p_playlist_id, p_song_id, SYSDATE);

  COMMIT;
EXCEPTION
  WHEN OTHERS THEN
    ROLLBACK;
    RAISE;
END sp_add_song_safely;`,
        note: 'Oracle uses RAISE_APPLICATION_ERROR instead of SIGNAL SQLSTATE. IS/DECLARE block, EXCEPTION WHEN OTHERS for automatic ROLLBACK on any error.'
      },
      {
        label: 'sp_merge_playlists',
        sql: `-- Stored Procedure: sp_merge_playlists
-- Moves all songs from a source playlist into a destination playlist,
-- skipping duplicates. Deletes the source playlist when done.
CREATE OR REPLACE PROCEDURE sp_merge_playlists(
  p_source_id IN NUMBER,
  p_dest_id   IN NUMBER
)
IS
  v_exists NUMBER;
BEGIN
  -- 1. Validate source playlist exists
  SELECT COUNT(*) INTO v_exists FROM playlists WHERE id = p_source_id;
  IF v_exists = 0 THEN
    RAISE_APPLICATION_ERROR(-20010, 'Source playlist not found.');
  END IF;

  -- 2. Validate destination playlist exists
  SELECT COUNT(*) INTO v_exists FROM playlists WHERE id = p_dest_id;
  IF v_exists = 0 THEN
    RAISE_APPLICATION_ERROR(-20011, 'Destination playlist not found.');
  END IF;

  -- 3. Insert non-duplicate songs from source into destination
  INSERT INTO playlist_songs (playlist_id, song_id, added_at)
  SELECT p_dest_id, song_id, SYSDATE
  FROM playlist_songs
  WHERE playlist_id = p_source_id
    AND song_id NOT IN (
      SELECT song_id FROM playlist_songs WHERE playlist_id = p_dest_id
    );

  -- 4. Remove source playlist songs and the playlist itself
  DELETE FROM playlist_songs WHERE playlist_id = p_source_id;
  DELETE FROM playlists WHERE id = p_source_id;

  COMMIT;
EXCEPTION
  WHEN OTHERS THEN
    ROLLBACK;
    RAISE;
END sp_merge_playlists;`,
        note: 'Second stored procedure. Merges two playlists, skipping duplicates via NOT IN subquery. Deletes source playlist atomically. Called via BEGIN sp_merge_playlists(:src, :dst); END;'
      },
      {
        label: 'tx_deactivate_user (ROLLBACK Demo)',
        sql: `-- Transaction: Deactivate user with cascading deletes
-- Toggle forceFailure to trigger a deliberate ROLLBACK.
DECLARE
  v_user_id NUMBER := :userId;
BEGIN
  -- Step 1: Status update (fails if CHECK constraint violated)
  UPDATE users SET status = 'Deactivated' WHERE id = v_user_id;

  -- Step 2: Cascade-delete owned playlists
  DELETE FROM playlist_songs
  WHERE playlist_id IN (SELECT id FROM playlists WHERE user_id = v_user_id);

  DELETE FROM playlists WHERE user_id = v_user_id;

  -- Step 3: Audit log
  INSERT INTO audit_log (action_type, table_name, details, executed_by, created_at)
  VALUES ('DEACTIVATE_USER', 'users',
          'User deactivated, playlists purged.',
          'ADMIN_PORTAL', SYSDATE);

  COMMIT;
EXCEPTION
  WHEN OTHERS THEN
    ROLLBACK;
    RAISE;
END;
-- If any step above throws, the full block rolls back automatically.`,
        note: 'Oracle anonymous block uses DECLARE...BEGIN...EXCEPTION...END. SYSDATE replaces NOW(). Bind variable :userId passed at runtime.'
      }
    ]
  }
];

export default function SQLAssignmentViewer() {
  const [expandedSection, setExpandedSection] = useState<number | null>(0);
  const [expandedQuery, setExpandedQuery] = useState<string | null>(null);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <FileCode size={18} style={{ color: 'var(--accent-cyan)' }} />
        <h2 style={{ fontSize: '16px', fontWeight: 700 }}>Oracle SQL Assignment Viewer</h2>
        <span className="badge badge-purple" style={{ marginLeft: 'auto' }}>queries.sql</span>
      </div>

      <div className="glass-card" style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
        <BookOpen size={16} style={{ color: 'var(--accent-orange)', flexShrink: 0 }} />
        <div style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
          This panel documents all Oracle SQL queries used in this project — seeding, views, triggers, stored procedures, and transactions.
          Click any query to expand it.
        </div>
      </div>

      {SECTIONS.map((section, si) => (
        <div key={si} className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
          <button
            onClick={() => setExpandedSection(expandedSection === si ? null : si)}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              padding: '16px 20px',
              background: expandedSection === si ? 'rgba(0,0,0,0.15)' : 'none',
              border: 'none',
              cursor: 'pointer',
              borderBottom: expandedSection === si ? 'var(--glass-border)' : 'none',
              textAlign: 'left'
            }}
          >
            <div style={{ width: '3px', height: '20px', borderRadius: '2px', background: section.color, flexShrink: 0 }} />
            <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)', flex: 1 }}>{section.title}</span>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{section.queries.length} queries</span>
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{expandedSection === si ? '▲' : '▼'}</span>
          </button>

          {expandedSection === si && (
            <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {section.queries.map((q, qi) => {
                const key = `${si}-${qi}`;
                const isOpen = expandedQuery === key;
                return (
                  <div key={qi} style={{ background: 'rgba(0,0,0,0.2)', borderRadius: '8px', overflow: 'hidden', border: 'var(--glass-border)' }}>
                    <button
                      onClick={() => setExpandedQuery(isOpen ? null : key)}
                      style={{
                        width: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        padding: '10px 14px',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        textAlign: 'left',
                        borderBottom: isOpen ? 'var(--glass-border)' : 'none'
                      }}
                    >
                      <CheckCircle size={13} style={{ color: section.color, flexShrink: 0 }} />
                      <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '12px', color: section.color, flex: 1 }}>{q.label}</span>
                      <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{isOpen ? '▲' : '▼'}</span>
                    </button>
                    {isOpen && (
                      <div style={{ padding: '14px' }}>
                        <pre className="code-block" style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                          {q.sql.split('\n').map((line, li) => {
                            const trimmed = line.trimStart();
                            const keywords = ['SELECT', 'FROM', 'WHERE', 'INSERT', 'INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE', 'CREATE', 'OR', 'REPLACE', 'VIEW', 'TABLE', 'TRIGGER', 'PROCEDURE', 'BEGIN', 'END', 'COMMIT', 'ROLLBACK', 'DECLARE', 'IF', 'THEN', 'JOIN', 'ON', 'ORDER', 'BY', 'FOR', 'EACH', 'ROW', 'AFTER', 'IN', 'IS', 'ALL', 'DUAL', 'EXCEPTION', 'WHEN', 'OTHERS', 'RAISE', 'NUMBER', 'SYSDATE', 'SYSTIMESTAMP', 'NULL'];
                            const isComment = trimmed.startsWith('--');
                            if (isComment) {
                              return <span key={li} className="code-comment">{line}{'\n'}</span>;
                            }
                            const tokens = line.split(/(\s+|[();,])/);
                            return (
                              <span key={li}>
                                {tokens.map((tok, ti) => {
                                  if (keywords.includes(tok.trim().toUpperCase())) {
                                    return <span key={ti} className="code-keyword">{tok}</span>;
                                  }
                                  if (tok.startsWith("'") || tok.startsWith('"')) {
                                    return <span key={ti} className="code-string">{tok}</span>;
                                  }
                                  return <span key={ti}>{tok}</span>;
                                })}
                                {'\n'}
                              </span>
                            );
                          })}
                        </pre>
                        <div style={{ marginTop: '8px', padding: '8px 12px', background: 'rgba(255,255,255,0.03)', borderRadius: '6px', borderLeft: `3px solid ${section.color}`, fontSize: '11px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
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
