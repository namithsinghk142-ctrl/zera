import React, { useState } from 'react';
import { FileCode, BookOpen, CheckCircle } from 'lucide-react';

const SECTIONS = [
  {
    title: 'Section 1: Seeding Mock Data',
    color: 'var(--accent-cyan)',
    queries: [
      {
        label: 'Insert Users',
        sql: `INSERT INTO users (username, email, status) VALUES
  ('python_papi', 'papi@python.io', 'Active'),
  ('dj_nugget', 'nugget@rdbms.org', 'Active'),
  ('synth_wave_fan', 'synth@retro.net', 'Active');`,
        note: 'Seeds 3 active users into the system catalog.'
      },
      {
        label: 'Insert Artists',
        sql: `INSERT INTO artists (name, genre, bio) VALUES
  ('Daft Punk', 'Electronic', 'Legendary French electronic music duo...'),
  ('The Weeknd', 'Pop/R&B', 'Canadian singer-songwriter...'),
  ('Hans Zimmer', 'Soundtrack', 'Academy Award-winning German composer...');`,
        note: 'Seeds artist records with genre metadata.'
      },
      {
        label: 'Insert Songs',
        sql: `INSERT INTO songs (title, album_id, duration_seconds, play_count, genre)
VALUES
  ('Blinding Lights', 2, 200, 250000, 'Synthwave'),
  ('Get Lucky', 1, 369, 142000, 'Disco/Funk'),
  ('Nightcall', 5, 258, 130000, 'Synthwave');`,
        note: 'Songs linked to albums via album_id FK.'
      }
    ]
  },
  {
    title: 'Section 2: View Definitions',
    color: 'var(--accent-purple)',
    queries: [
      {
        label: 'vw_trending_tracks',
        sql: `CREATE VIEW vw_trending_tracks AS
SELECT
  s.id AS song_id,
  s.title AS song_title,
  a.name AS artist_name,
  al.title AS album_title,
  s.duration_seconds,
  s.play_count,
  s.genre
FROM songs s
JOIN albums al ON s.album_id = al.id
JOIN artists a  ON al.artist_id = a.id
ORDER BY s.play_count DESC;`,
        note: 'Denormalized view joining songs → albums → artists, sorted by popularity.'
      },
      {
        label: 'vw_playlist_directory',
        sql: `CREATE VIEW vw_playlist_directory AS
SELECT
  p.id AS playlist_id,
  p.name AS playlist_name,
  p.description,
  u.username AS owner_name,
  p.song_count,
  p.total_duration_seconds,
  p.created_at
FROM playlists p
JOIN users u ON p.user_id = u.id;`,
        note: 'Joins playlists to their owners. song_count is maintained by triggers.'
      }
    ]
  },
  {
    title: 'Section 3: Trigger Verifications',
    color: 'var(--accent-orange)',
    queries: [
      {
        label: 'AFTER INSERT Trigger',
        sql: `CREATE TRIGGER fn_playlist_song_added
AFTER INSERT ON playlist_songs
FOR EACH ROW
BEGIN
  UPDATE playlists
  SET
    song_count = song_count + 1,
    total_duration_seconds = total_duration_seconds + (
      SELECT duration_seconds FROM songs WHERE id = NEW.song_id
    )
  WHERE id = NEW.playlist_id;

  INSERT INTO audit_log (action_type, table_name, details, executed_by, timestamp)
  VALUES ('INSERT_SONG', 'playlist_songs',
          'Track ID ' || NEW.song_id || ' added to Playlist ID ' || NEW.playlist_id,
          'SQLITE_TRIGGER', CURRENT_TIMESTAMP);
END;`,
        note: 'Fires on every playlist_songs INSERT. Updates denormalized counters atomically.'
      },
      {
        label: 'AFTER DELETE Trigger',
        sql: `CREATE TRIGGER fn_playlist_song_removed
AFTER DELETE ON playlist_songs
FOR EACH ROW
BEGIN
  UPDATE playlists
  SET
    song_count = song_count - 1,
    total_duration_seconds = total_duration_seconds - (
      SELECT duration_seconds FROM songs WHERE id = OLD.song_id
    )
  WHERE id = OLD.playlist_id;

  INSERT INTO audit_log (action_type, table_name, details, executed_by, timestamp)
  VALUES ('DELETE_SONG', 'playlist_songs',
          'Track ID ' || OLD.song_id || ' removed from Playlist ID ' || OLD.playlist_id,
          'SQLITE_TRIGGER', CURRENT_TIMESTAMP);
END;`,
        note: 'Mirror of the INSERT trigger. Decrements counters and logs the removal.'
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
CREATE PROCEDURE sp_add_song_safely(IN p_playlist_id INT, IN p_song_id INT)
BEGIN
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN ROLLBACK; RESIGNAL; END;

  START TRANSACTION;

  -- 1. Verify playlist exists
  IF NOT EXISTS (SELECT 1 FROM playlists WHERE id = p_playlist_id)
    THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Playlist not found.';
  END IF;

  -- 2. Check for duplicate
  IF EXISTS (SELECT 1 FROM playlist_songs
             WHERE playlist_id = p_playlist_id AND song_id = p_song_id)
    THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Duplicate entry (Unique Constraint).';
  END IF;

  -- 3. Check song limit
  IF (SELECT song_count FROM playlists WHERE id = p_playlist_id) >= 20
    THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Playlist full (max 20 songs).';
  END IF;

  INSERT INTO playlist_songs (playlist_id, song_id, added_at)
  VALUES (p_playlist_id, p_song_id, NOW());

  COMMIT;
END;`,
        note: 'Full ACID procedure with EXIT HANDLER for automatic ROLLBACK on any error.'
      },
      {
        label: 'tx_deactivate_user (ROLLBACK Demo)',
        sql: `-- Transaction: Deactivate user with cascading deletes
-- Toggle forceFailure to trigger a deliberate ROLLBACK.

BEGIN TRANSACTION;

  -- Step 1: Status update (will fail if CHECK constraint violated)
  UPDATE users SET status = 'Deactivated' WHERE id = :userId;

  -- Step 2: Cascade-delete owned playlists
  DELETE FROM playlist_songs
  WHERE playlist_id IN (SELECT id FROM playlists WHERE user_id = :userId);

  DELETE FROM playlists WHERE user_id = :userId;

  -- Step 3: Audit log
  INSERT INTO audit_log (action_type, table_name, details, executed_by, timestamp)
  VALUES ('DEACTIVATE_USER', 'users',
          'User deactivated, playlists purged.',
          'ADMIN_PORTAL', NOW());

COMMIT;
-- If any step above throws, the full transaction rolls back automatically.`,
        note: 'A multi-step ACID transaction. Use the "Force Rollback" checkbox in the Procedures tab to see a live rollback.'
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
        <h2 style={{ fontSize: '16px', fontWeight: 700 }}>SQL Assignment Viewer</h2>
        <span className="badge badge-purple" style={{ marginLeft: 'auto' }}>queries.sql</span>
      </div>

      <div className="glass-card" style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
        <BookOpen size={16} style={{ color: 'var(--accent-orange)', flexShrink: 0 }} />
        <div style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
          This panel documents all SQL queries used in this project — seeding, views, triggers, stored procedures, and transactions.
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
                            let colored = line;
                            const keywords = ['SELECT', 'FROM', 'WHERE', 'INSERT', 'INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE', 'CREATE', 'VIEW', 'TABLE', 'TRIGGER', 'PROCEDURE', 'BEGIN', 'END', 'COMMIT', 'ROLLBACK', 'START', 'TRANSACTION', 'IF', 'THEN', 'CALL', 'JOIN', 'ON', 'ORDER', 'BY', 'FOR', 'EACH', 'ROW', 'AFTER', 'IN'];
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
