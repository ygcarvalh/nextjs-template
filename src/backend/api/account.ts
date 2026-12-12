import "server-only";
import { apiSend } from "@/backend/api/client";
import type { AccountStore } from "@/backend/contract";

export const apiAccount: AccountStore = {
  async updateProfile({ email, name }) {
    await apiSend("PATCH", "/users/me", { email, name });
  },

  async changePassword({ currentPassword, newPassword }) {
    await apiSend("POST", "/auth/password", {
      current_password: currentPassword,
      new_password: newPassword,
    });
  },

  async deleteAccount(password) {
    await apiSend("DELETE", "/users/me", { password });
  },
};
