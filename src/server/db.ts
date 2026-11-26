import { Database } from "bun:sqlite";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import type {
  GameMode,
  NewScoreInput,
  ScoreCreateResponse,
  ScoreEntry,
  ScoreFilterMode,
} from "../shared/types";

export interface ScoreQueryOptions {
  mode?: ScoreFilterMode;
  limit?: number;
}

export interface ScoreRepository {
  getTopScores(options?: ScoreQueryOptions): ScoreEntry[];
  addScore(input: NewScoreInput): ScoreCreateResponse;
  ping(): boolean;
  close(): void;
}

interface ScoreRow {
  id: number;
  player_names: string;
  mode: string;
  score: number;
  act_reached: number;
  max_combo: number;
  chaos_modifiers: string;
  created_at: string;
}

const INITIAL_SEEDS: NewScoreInput[] = [
  {
    playerNames: "CLUCK",
    mode: "solo",
    score: 12450,
    actReached: 3,
    maxCombo: 15,
    chaosModifiers: [],
  },
  {
    playerNames: "TINA",
    mode: "solo",
    score: 9800,
    actReached: 2,
    maxCombo: 11,
    chaosModifiers: [],
  },
  {
    playerNames: "BARON",
    mode: "solo",
    score: 7200,
    actReached: 2,
    maxCombo: 8,
    chaosModifiers: [],
  },
];

function parseModifiers(raw: string): string[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((item): item is string => typeof item === "string");
    }
    return [];
  } catch {
    return [];
  }
}

function mapRow(row: ScoreRow): ScoreEntry {
  const mode: GameMode =
    row.mode === "local2p" || row.mode === "online" ? row.mode : "solo";
  return {
    id: row.id,
    playerNames: row.player_names,
    mode,
    score: row.score,
    actReached: row.act_reached,
    maxCombo: row.max_combo,
    chaosModifiers: parseModifiers(row.chaos_modifiers),
    createdAt: row.created_at,
  };
}

export class SqliteScoreRepository implements ScoreRepository {
  private readonly db: Database;

  constructor(dbPath: string = "data/turkeytime.sqlite") {
    if (dbPath !== ":memory:") {
      mkdirSync(dirname(dbPath), { recursive: true });
    }
    this.db = new Database(dbPath, { create: true });
    this.db.exec("PRAGMA journal_mode = WAL;");
    this.db.exec("PRAGMA synchronous = NORMAL;");
    this.initSchema();
    this.seedIfEmpty();
  }

  private initSchema(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS scores (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        player_names TEXT NOT NULL,
        mode TEXT NOT NULL DEFAULT 'solo',
        score INTEGER NOT NULL,
        act_reached INTEGER NOT NULL DEFAULT 1,
        max_combo INTEGER NOT NULL DEFAULT 1,
        chaos_modifiers TEXT NOT NULL DEFAULT '[]',
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE INDEX IF NOT EXISTS idx_scores_rank ON scores (score DESC, id ASC);
      CREATE INDEX IF NOT EXISTS idx_scores_mode ON scores (mode, score DESC);
    `);
  }

  private seedIfEmpty(): void {
    const row = this.db
      .query<{ count: number }, []>("SELECT COUNT(*) as count FROM scores")
      .get();

    if ((row?.count ?? 0) > 0) return;

    const insert = this.db.query<
      null,
      [string, string, number, number, number, string]
    >(
      `INSERT INTO scores (player_names, mode, score, act_reached, max_combo, chaos_modifiers)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6)`,
    );

    const tx = this.db.transaction(() => {
      for (const seed of INITIAL_SEEDS) {
        insert.run(
          seed.playerNames,
          seed.mode,
          seed.score,
          seed.actReached,
          seed.maxCombo,
          JSON.stringify(seed.chaosModifiers),
        );
      }
    });
    tx();
  }

  getTopScores(options: ScoreQueryOptions = {}): ScoreEntry[] {
    const mode = options.mode ?? "all";
    const limit = Math.max(1, Math.min(100, Math.floor(options.limit ?? 10)));

    if (mode === "all") {
      const rows = this.db
        .query<ScoreRow, [number]>(
          `SELECT id, player_names, mode, score, act_reached, max_combo, chaos_modifiers, created_at
           FROM scores
           ORDER BY score DESC, id ASC
           LIMIT ?1`,
        )
        .all(limit);
      return rows.map(mapRow);
    }

    const rows = this.db
      .query<ScoreRow, [string, number]>(
        `SELECT id, player_names, mode, score, act_reached, max_combo, chaos_modifiers, created_at
         FROM scores
         WHERE mode = ?1
         ORDER BY score DESC, id ASC
         LIMIT ?2`,
      )
      .all(mode, limit);
    return rows.map(mapRow);
  }

  addScore(input: NewScoreInput): ScoreCreateResponse {
    const inserted = this.db
      .query<ScoreRow, [string, string, number, number, number, string]>(
        `INSERT INTO scores (player_names, mode, score, act_reached, max_combo, chaos_modifiers)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6)
         RETURNING id, player_names, mode, score, act_reached, max_combo, chaos_modifiers, created_at`,
      )
      .get(
        input.playerNames,
        input.mode,
        Math.floor(input.score),
        Math.floor(input.actReached),
        Math.floor(input.maxCombo),
        JSON.stringify(input.chaosModifiers),
      );

    if (!inserted) {
      throw new Error("Failed to insert score entry");
    }

    const rankRow = this.db
      .query<{ higherCount: number }, [number, number]>(
        `SELECT COUNT(*) as higherCount
         FROM scores
         WHERE score > ?1 OR (score = ?1 AND id < ?2)`,
      )
      .get(inserted.score, inserted.id);

    return {
      entry: mapRow(inserted),
      rank: (rankRow?.higherCount ?? 0) + 1,
    };
  }

  ping(): boolean {
    try {
      const row = this.db.query<{ ok: number }, []>("SELECT 1 as ok").get();
      return row?.ok === 1;
    } catch {
      return false;
    }
  }

  close(): void {
    this.db.close();
  }
}
