import { DatabaseSync } from "node:sqlite";
import { makeMemo, type Commitment, type Receipt } from "./proof.js";

type StoredEvent = {
  event_id: string;
  commitment: string;
  memo: string;
  attempt: string | null;
  transaction_id: string | null;
  slot: string | null;
  retry_count: number;
  last_error: string | null;
};

export class ProofStore {
  private readonly db: DatabaseSync;

  constructor(path: string, issuer: string) {
    this.db = new DatabaseSync(path);
    try {
      this.db.exec(`
        PRAGMA busy_timeout = 5000;
        PRAGMA journal_mode = WAL;
        CREATE TABLE IF NOT EXISTS issuer (id INTEGER PRIMARY KEY CHECK (id = 1), address TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS events (
          event_id TEXT PRIMARY KEY,
          receivable_id TEXT NOT NULL,
          sequence INTEGER NOT NULL,
          commitment TEXT NOT NULL,
          memo TEXT NOT NULL,
          attempt TEXT,
          transaction_id TEXT UNIQUE,
          slot TEXT,
          retry_count INTEGER NOT NULL DEFAULT 0,
          next_attempt_at INTEGER NOT NULL DEFAULT 0,
          last_error TEXT,
          UNIQUE (receivable_id, sequence)
        ) STRICT;
        CREATE INDEX IF NOT EXISTS pending_events ON events (next_attempt_at) WHERE transaction_id IS NULL;
      `);
      this.db.prepare("INSERT INTO issuer VALUES (1, ?) ON CONFLICT DO NOTHING").run(issuer);
      if (this.db.prepare("SELECT address FROM issuer WHERE id = 1").get()?.address !== issuer) {
        throw new Error("The proof database belongs to a different Devnet issuer");
      }
    } catch (error) {
      this.db.close();
      throw error;
    }
  }

  close(): void {
    this.db.close();
  }

  get(eventId: string): StoredEvent | undefined {
    return this.db.prepare("SELECT * FROM events WHERE event_id = ?").get(eventId) as StoredEvent | undefined;
  }

  enqueue(commitment: Commitment): StoredEvent | undefined {
    const { eventId, receivableId, sequence } = commitment.event;
    const memo = makeMemo(commitment);
    this.db.prepare(`
      INSERT INTO events (event_id, receivable_id, sequence, commitment, memo)
      VALUES (?, ?, ?, ?, ?) ON CONFLICT DO NOTHING
    `).run(eventId, receivableId, sequence, JSON.stringify(commitment), memo);
    const stored = this.get(eventId);
    if (stored?.memo === memo || stored?.memo === makeMemo(commitment, 1)) return stored;
    return undefined;
  }

  next(): StoredEvent | undefined {
    return this.db.prepare(`
      SELECT * FROM events WHERE transaction_id IS NULL AND next_attempt_at <= ?
      ORDER BY next_attempt_at, rowid LIMIT 1
    `).get(Date.now()) as StoredEvent | undefined;
  }

  saveAttempt(eventId: string, attempt: string): boolean {
    const { changes } = this.db.prepare(`
      UPDATE events SET attempt = ? WHERE event_id = ? AND transaction_id IS NULL AND attempt IS NULL
    `).run(attempt, eventId);
    return changes === 1;
  }

  finalize(eventId: string, attempt: string, transactionId: string, slot: string, memo: string): void {
    this.db.prepare(`
      UPDATE events SET transaction_id = ?, slot = ?, memo = ?, attempt = NULL, last_error = NULL
      WHERE event_id = ? AND transaction_id IS NULL AND attempt = ?
    `).run(transactionId, slot, memo, eventId, attempt);
  }

  retry(eventId: string, attempt: string | null, code: string, clearAttempt = false): void {
    this.db.prepare(`
      UPDATE events SET attempt = ?, last_error = ?,
        next_attempt_at = ? + MIN(60000, 1000 * (1 << MIN(retry_count, 6))),
        retry_count = retry_count + 1
      WHERE event_id = ? AND transaction_id IS NULL AND attempt IS ?
    `).run(clearAttempt ? null : attempt, code, Date.now(), eventId, attempt);
  }

  proofs(receivableId: string): { receipt: Receipt; slot: string; memo: string }[] {
    const rows = this.db.prepare(`
      SELECT commitment, transaction_id, slot, memo FROM events
      WHERE receivable_id = ? AND transaction_id IS NOT NULL ORDER BY sequence
    `).all(receivableId) as (Pick<StoredEvent, "commitment" | "memo"> & {
      transaction_id: string;
      slot: string;
    })[];
    return rows.map((row) => ({
      receipt: { ...JSON.parse(row.commitment) as Commitment, transactionId: row.transaction_id },
      slot: row.slot,
      memo: row.memo,
    }));
  }
}
