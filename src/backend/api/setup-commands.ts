export const setupCommands: readonly string[] = [
  "git clone <this-repo> my-app && cd my-app",
  "pnpm install",
  "docker compose up -d   # in the sibling fastapi-template",
  "cp .env.example .env.local",
  "pnpm dev",
];
