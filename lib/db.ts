import "server-only";
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import type { Review } from "./review-types";

// SQLite встроен в Node 22+, отдельный сервер базы не нужен.
const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), "data");

const g = globalThis as unknown as { __krDb?: DatabaseSync };

export function db(): DatabaseSync {
  if (g.__krDb) return g.__krDb;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const d = new DatabaseSync(path.join(DATA_DIR, "app.db"));
  d.exec(`
    PRAGMA journal_mode = WAL;
    DROP TABLE IF EXISTS checks;
    DROP TABLE IF EXISTS messages;
    CREATE TABLE IF NOT EXISTS reviews (
      id TEXT PRIMARY KEY,
      input_hash TEXT NOT NULL,
      kind TEXT NOT NULL,
      report TEXT NOT NULL,
      ip_hash TEXT,
      created_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS reviews_hash ON reviews(input_hash);
    CREATE INDEX IF NOT EXISTS reviews_ip ON reviews(ip_hash, created_at);
    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      check_id TEXT,
      visitor TEXT,
      created_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS events_name ON events(name, created_at);
  `);
  g.__krDb = d;
  return d;
}

export function newId(len = 12): string {
  const alphabet = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.randomBytes(len);
  let out = "";
  for (let i = 0; i < len; i++) out += alphabet[bytes[i] % alphabet.length];
  return out;
}

export function sha(s: string): string {
  return crypto.createHash("sha256").update(s).digest("hex");
}

export function hashIp(ip: string): string {
  return sha((process.env.IP_SALT || "krasnaya-ruchka") + ip).slice(0, 24);
}

export function saveReview(r: Review, inputHash: string, kind: "text" | "image", ipHash: string): string {
  const id = newId();
  db()
    .prepare("INSERT INTO reviews (id, input_hash, kind, report, ip_hash, created_at) VALUES (?, ?, ?, ?, ?, ?)")
    .run(id, inputHash, kind, JSON.stringify(r), ipHash, Date.now());
  return id;
}

export function getReview(id: string): Review | undefined {
  const row = db().prepare("SELECT report, created_at FROM reviews WHERE id = ?").get(id) as
    | { report: string; created_at: number }
    | undefined;
  if (!row) return undefined;
  return { ...(JSON.parse(row.report) as Review), createdAt: row.created_at };
}

// Такая же переписка уже разбиралась: отдаём готовый разбор и не тратим токены.
export function findCached(inputHash: string): string | undefined {
  const row = db()
    .prepare("SELECT id FROM reviews WHERE input_hash = ? AND created_at > ? ORDER BY created_at DESC LIMIT 1")
    .get(inputHash, Date.now() - 30 * 86400_000) as { id: string } | undefined;
  return row?.id;
}

export function countToday(ipHash?: string): number {
  const since = Date.now() - 86400_000;
  const row = ipHash
    ? db().prepare("SELECT COUNT(*) AS n FROM reviews WHERE ip_hash = ? AND created_at > ?").get(ipHash, since)
    : db().prepare("SELECT COUNT(*) AS n FROM reviews WHERE created_at > ?").get(since);
  return Number((row as { n: number }).n);
}

export function track(name: string, refId?: string | null, visitor?: string | null) {
  db()
    .prepare("INSERT INTO events (name, check_id, visitor, created_at) VALUES (?, ?, ?, ?)")
    .run(name, refId ?? null, visitor ?? null, Date.now());
}
