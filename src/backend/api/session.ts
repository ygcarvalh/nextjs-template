import "server-only";
import { z } from "zod";
import { apiGet, apiSend } from "@/backend/api/client";
import { exchangeCredentials, revokeRefresh } from "@/backend/api/token-exchange";
import { clearTokens, readTokens, writeTokens } from "@/backend/api/tokens";
import { ApiError } from "@/backend/errors";
import type { SessionProvider } from "@/features/auth/server/session-provider";
import { toSession } from "@/features/auth/types";
import { outboundRequestId } from "@/lib/request-id-server";

const CONFLICT = 409;
const ADMIN_ROLE = "superadmin";

const apiUserSchema = z
  .object({
    id: z.number().int().positive(),
    email: z.email(),
    name: z.string().nullable(),
    roles: z.array(z.string()),
  })
  .transform(({ roles, ...user }) => ({
    ...user,
    role: roles.includes(ADMIN_ROLE) ? ("admin" as const) : ("user" as const),
  }));

export const apiSessionProvider: SessionProvider = {
  async read() {
    const { access, refresh } = await readTokens();
    if (!access && !refresh) {
      return null;
    }

    try {
      const parsed = apiUserSchema.safeParse(await apiGet<unknown>("/users/me"));
      return parsed.success ? toSession(parsed.data) : null;
    } catch (error) {
      if (error instanceof ApiError) {
        return null;
      }
      throw error;
    }
  },

  async create(credentials) {
    const pair = await exchangeCredentials(credentials, await outboundRequestId());
    if (!pair) {
      return null;
    }
    await writeTokens(pair);
    return this.read();
  },

  async register(registration) {
    try {
      await apiSend("POST", "/users", registration);
    } catch (error) {
      if (error instanceof ApiError) {
        return { refused: error.status === CONFLICT ? "taken" : "unavailable" };
      }
      throw error;
    }

    const session = await this.create({
      email: registration.email,
      password: registration.password,
    });
    return session ?? { refused: "unavailable" };
  },

  async destroy() {
    const { refresh } = await readTokens();
    if (refresh) {
      await revokeRefresh(refresh, await outboundRequestId());
    }
    await clearTokens();
  },
};
