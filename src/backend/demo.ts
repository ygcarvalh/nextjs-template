import type { RequestEntry } from "@/backend/contract";

export const DEMO_ACCOUNT = {
  email: "demo@example.com",
  password: "demo-password-1",
  name: "Demo User",
} as const;

export const DEMO_NOTES: readonly string[] = [
  "Read the architecture section of the README",
  "Try the language and theme switches in settings",
  "Open the request log and filter it by outcome",
  "Copy the correlation id from an error toast",
  "Replace this note with your first feature",
];

export const DEMO_REQUESTS: readonly RequestEntry[] = [
  { requestId: "demo-0001", method: "GET", path: "/api/notes", statusCode: 200, durationMs: 4.2 },
  { requestId: "demo-0002", method: "POST", path: "/api/notes", statusCode: 201, durationMs: 9.8 },
  { requestId: "demo-0003", method: "GET", path: "/api/notes", statusCode: 200, durationMs: 3.1 },
  { requestId: "demo-0004", method: "POST", path: "/api/notes", statusCode: 415, durationMs: 1.4 },
  {
    requestId: "demo-0005",
    method: "PATCH",
    path: "/api/account",
    statusCode: 409,
    durationMs: 6.7,
  },
  {
    requestId: "demo-0006",
    method: "POST",
    path: "/api/account/password",
    statusCode: 403,
    durationMs: 88.5,
  },
  { requestId: "demo-0007", method: "GET", path: "/api/notes", statusCode: 500, durationMs: 12.3 },
  { requestId: "demo-0008", method: "POST", path: "/api/notes", statusCode: 201, durationMs: 8.9 },
];
