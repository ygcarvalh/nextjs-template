import { type Account, credentialsFromEnv } from "../support";

const API_URL = process.env.API_URL ?? "http://127.0.0.1:8000/api/v1";

export const serverEnv = { API_URL };

async function reachable(): Promise<boolean> {
  const health = new URL("/health", API_URL);
  const response = await fetch(health, { signal: AbortSignal.timeout(3000) }).catch(() => null);
  return Boolean(response?.ok);
}

async function register(): Promise<Account> {
  const account = {
    email: `e2e-${Date.now().toString(36)}@example.com`,
    password: `e2e-${Math.random().toString(36).slice(2)}-password`,
  };

  const response = await fetch(`${API_URL}/users`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ ...account, name: "End to end" }),
  });

  if (!response.ok) {
    throw new Error(
      `The API refused to register an end-to-end account (${response.status}). ` +
        "Registration may be rate limited; wait a minute and try again.",
    );
  }

  return account;
}

export async function prepareAccount(): Promise<Account> {
  if (!(await reachable())) {
    throw new Error(
      `The API at ${API_URL} did not answer. Start the sibling fastapi-template first: docker compose up -d`,
    );
  }
  return credentialsFromEnv() ?? (await register());
}

export async function removeAccount(account: Account): Promise<void> {
  const tokens = await fetch(`${API_URL}/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ username: account.email, password: account.password }),
  })
    .then((response) => (response.ok ? response.json() : null))
    .catch(() => null);

  if (tokens?.access_token) {
    await fetch(`${API_URL}/users/me`, {
      method: "DELETE",
      headers: {
        authorization: `Bearer ${tokens.access_token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ password: account.password }),
    }).catch(() => null);
  }
}
