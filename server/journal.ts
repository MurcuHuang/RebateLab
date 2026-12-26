import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";
import { cases, type Appeal } from "../src/domain/cases.ts";
import { receipt } from "../src/domain/reconcile.ts";

function digest(value: string) {
  return createHash("sha256").update(value).digest("hex");
}
export function revision(c: Appeal) {
  return digest(JSON.stringify(receipt(c, true)));
}
export type Event = {
  seq: number;
  caseId: string;
  requestId: string;
  revision: string;
  created: string;
  previous: string;
  hash: string;
  payload: string;
};
export class Conflict extends Error {}
function eventHash(e: Omit<Event, "hash">) {
  return digest(
    JSON.stringify([e.seq, e.caseId, e.requestId, e.revision, e.created, e.previous, e.payload]),
  );
}
export function verify(events: Event[]) {
  let previous = "root";
  let seq = 0;
  for (const e of events) {
    if (
      e.previous !== previous ||
      e.seq !== ++seq ||
      eventHash(e) !== e.hash ||
      digest(e.payload) !== e.revision
    )
      return false;
    previous = e.hash;
  }
  return true;
}
export class Journal {
  db: DatabaseSync;
  constructor(path: string) {
    this.db = new DatabaseSync(path);
    this.db.exec(`PRAGMA busy_timeout=3000;
 PRAGMA journal_mode=WAL;
 CREATE TABLE IF NOT EXISTS reviews (
 seq INTEGER PRIMARY KEY, caseId TEXT NOT NULL UNIQUE,
 requestId TEXT NOT NULL UNIQUE, revision TEXT NOT NULL,
 created TEXT NOT NULL, previous TEXT NOT NULL, hash TEXT NOT NULL, payload TEXT NOT NULL
 ) STRICT;`);
    if (!verify(this.all())) throw Error("Journal integrity check failed");
  }
  all() {
    return this.db.prepare("SELECT * FROM reviews ORDER BY seq").all() as Event[];
  }
  record(caseId: string, requestId: string, expected: string) {
    const c = cases.find((x) => x.id === caseId);
    if (!c || revision(c) !== expected) throw new Conflict("Refresh case revision");
    const snapshot = receipt(c, true);
    if (!snapshot.ready) throw new Conflict("Evidence incomplete");
    this.db.exec("BEGIN IMMEDIATE");
    try {
      const history = this.all();
      if (!verify(history)) throw Error("Journal integrity check failed");
      const existing = history.find((e) => e.requestId === requestId || e.caseId === caseId);
      if (existing) {
        if (
          existing.requestId !== requestId ||
          existing.caseId !== caseId ||
          existing.revision !== expected
        )
          throw new Conflict("Review already recorded or key reused");
        this.db.exec("COMMIT");
        return { event: existing, replayed: true };
      }
      const entry = {
        seq: history.length + 1,
        caseId,
        requestId,
        revision: expected,
        created: new Date().toISOString(),
        previous: history.at(-1)?.hash ?? "root",
        payload: JSON.stringify(snapshot),
      };
      const event = { ...entry, hash: eventHash(entry) };
      this.db
        .prepare(
          "INSERT INTO reviews (seq,caseId,requestId,revision,created,previous,hash,payload) VALUES ($seq,$caseId,$requestId,$revision,$created,$previous,$hash,$payload)",
        )
        .run(event);
      this.db.exec("COMMIT");
      return { event, replayed: false };
    } catch (e) {
      this.db.exec("ROLLBACK");
      throw e;
    }
  }
  close() {
    this.db.close();
  }
}
