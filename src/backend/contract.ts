import type { NextRequest, NextResponse } from "next/server";
import type { SessionProvider } from "@/features/auth/server/session-provider";
import type { NotesRepository } from "@/features/notes/server/notes-repository";
import type { StoredPreferences } from "@/features/preferences/types";
import type { RequestFilters, RequestPage } from "@/features/requests/types";

export interface ProfileChange {
  email: string;
  name: string | null;
}

export interface PasswordChange {
  currentPassword: string;
  newPassword: string;
}

export interface AccountStore {
  updateProfile(change: ProfileChange): Promise<void>;
  changePassword(change: PasswordChange): Promise<void>;
  deleteAccount(password: string): Promise<void>;
}

export interface PreferencesStore {
  read(): Promise<StoredPreferences | null>;
  save(patch: Partial<StoredPreferences>): Promise<void>;
}

export interface RequestEntry {
  requestId: string;
  method: string;
  path: string;
  statusCode: number;
  durationMs: number;
}

export interface RequestLog {
  list(filters: RequestFilters): Promise<RequestPage | null>;
  record?(entry: RequestEntry): void;
}

export interface Backend {
  session: SessionProvider;
  account: AccountStore;
  preferences: PreferencesStore;
  requests: RequestLog;
  served(): Promise<Set<string>>;
  notes: NotesRepository;
}

export interface GateState {
  signedIn: boolean;
  seal(response: NextResponse): void;
}

export interface SessionGate {
  open(request: NextRequest, forwarded: Headers, requestId: string): Promise<GateState>;
}
