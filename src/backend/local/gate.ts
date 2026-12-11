import type { SessionGate } from "@/backend/contract";
import { database } from "@/backend/local/database";
import { SESSION_COOKIE } from "@/backend/local/session-cookie";
import { isActiveToken } from "@/backend/local/session-token";

export const sessionGate: SessionGate = {
  async open(request) {
    const token = request.cookies.get(SESSION_COOKIE)?.value;
    return {
      signedIn: token !== undefined && isActiveToken(database(), token),
      seal: () => undefined,
    };
  },
};
