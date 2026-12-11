import { env } from "@/env";

const isSecureOrigin = env.NEXT_PUBLIC_APP_URL.startsWith("https://");

export const SESSION_COOKIE = isSecureOrigin ? "__Host-session" : "session";
export const SESSION_LIFETIME_SECONDS = 7 * 24 * 60 * 60;

export const sessionCookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: isSecureOrigin,
  path: "/",
  maxAge: SESSION_LIFETIME_SECONDS,
} as const;
