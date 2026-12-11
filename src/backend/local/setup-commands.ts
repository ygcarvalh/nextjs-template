export const setupCommands: readonly string[] = [
  "git clone <this-repo> my-app && cd my-app",
  "pnpm install",
  "cp .env.example .env.local",
  "pnpm dev",
];
