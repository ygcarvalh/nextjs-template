import "server-only";
import type { AccountStore } from "@/backend/contract";
import { ApiError } from "@/backend/errors";
import type { Database } from "@/backend/local/database";
import { hashPassword, verifyPassword } from "@/backend/local/passwords";
import type { SessionStore } from "@/backend/local/session-store";
import { findUserByEmail, findUserById } from "@/backend/local/users";

const UNAUTHORIZED = 401;
const FORBIDDEN = 403;
const CONFLICT = 409;

export function createAccount(getDatabase: () => Database, store: SessionStore): AccountStore {
  async function signedInUser() {
    const id = await store.userId();
    const user = id === null ? undefined : findUserById(getDatabase(), id);
    if (!user) {
      throw new ApiError(UNAUTHORIZED, "Authentication required", null);
    }
    return user;
  }

  return {
    async updateProfile({ email, name }) {
      const user = await signedInUser();
      const database = getDatabase();
      const owner = findUserByEmail(database, email);
      if (owner && owner.id !== user.id) {
        throw new ApiError(CONFLICT, "Email already registered", null);
      }
      database
        .prepare("UPDATE users SET email = ?, name = ? WHERE id = ?")
        .run(email, name, user.id);
    },

    async changePassword({ currentPassword, newPassword }) {
      const user = await signedInUser();
      if (!(await verifyPassword(currentPassword, user.password_hash))) {
        throw new ApiError(FORBIDDEN, "Current password is incorrect", null);
      }
      getDatabase()
        .prepare("UPDATE users SET password_hash = ? WHERE id = ?")
        .run(await hashPassword(newPassword), user.id);
      await store.closeOthers(user.id);
    },

    async deleteAccount(password) {
      const user = await signedInUser();
      if (!(await verifyPassword(password, user.password_hash))) {
        throw new ApiError(FORBIDDEN, "Password is incorrect", null);
      }
      getDatabase().prepare("DELETE FROM users WHERE id = ?").run(user.id);
    },
  };
}
