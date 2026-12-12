import "server-only";
import type { RequestLog } from "@/backend/contract";
import type { Database } from "@/backend/local/database";
import { REQUESTS_PAGE_SIZE, type RequestPage } from "@/features/requests/types";
import { type Outcome, outcomeOf } from "@/lib/outcome";

const MAX_LOGGED_REQUESTS = 10_000;
const PRUNE_EVERY = 100;

const OUTCOME_CLAUSES: Record<Outcome, string> = {
  success: "status_code BETWEEN 1 AND 399",
  warning: "status_code BETWEEN 400 AND 499",
  error: "(status_code >= 500 OR status_code = 0)",
};

interface LogRow {
  id: number;
  request_id: string;
  method: string;
  path: string;
  status_code: number;
  duration_ms: number;
  created_at: string;
}

function decodeCursor(cursor: string | null): number | null {
  const id = Number(Buffer.from(cursor ?? "", "base64url").toString());
  return Number.isInteger(id) && id > 0 ? id : null;
}

function encodeCursor(id: number): string {
  return Buffer.from(String(id)).toString("base64url");
}

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (character) => `\\${character}`);
}

export function createRequests(getDatabase: () => Database): RequestLog {
  return {
    async list(filters) {
      const clauses: string[] = [];
      const values: (string | number)[] = [];
      const before = decodeCursor(filters.cursor);

      if (filters.outcome) {
        clauses.push(OUTCOME_CLAUSES[filters.outcome]);
      }
      if (filters.path) {
        clauses.push("path LIKE ? ESCAPE '\\'");
        values.push(`%${escapeLike(filters.path)}%`);
      }
      if (filters.requestId) {
        clauses.push("request_id = ?");
        values.push(filters.requestId);
      }
      if (before !== null) {
        clauses.push("id < ?");
        values.push(before);
      }

      const where = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";
      const rows = getDatabase()
        .prepare(`SELECT * FROM request_logs ${where} ORDER BY id DESC LIMIT ?`)
        .all(...values, REQUESTS_PAGE_SIZE + 1) as unknown as LogRow[];

      const hasMore = rows.length > REQUESTS_PAGE_SIZE;
      const items = rows.slice(0, REQUESTS_PAGE_SIZE);
      const page: RequestPage = {
        items: items.map((row) => ({
          ...row,
          client_ip: null,
          user_id: null,
          outcome: outcomeOf(row.status_code),
        })),
        limit: REQUESTS_PAGE_SIZE,
        next_cursor: hasMore ? encodeCursor(items[items.length - 1].id) : null,
      };
      return page;
    },

    record(entry) {
      const database = getDatabase();
      const { lastInsertRowid } = database
        .prepare(
          `INSERT INTO request_logs (request_id, method, path, status_code, duration_ms, created_at)
           VALUES (?, ?, ?, ?, ?, ?)`,
        )
        .run(
          entry.requestId,
          entry.method,
          entry.path,
          entry.statusCode,
          entry.durationMs,
          new Date().toISOString(),
        );
      if (Number(lastInsertRowid) % PRUNE_EVERY === 0) {
        database
          .prepare("DELETE FROM request_logs WHERE id <= ?")
          .run(Number(lastInsertRowid) - MAX_LOGGED_REQUESTS);
      }
    },
  };
}
