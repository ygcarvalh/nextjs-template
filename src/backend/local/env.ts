import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

export const backendEnv = createEnv({
  server: {
    DATABASE_PATH: z.string().min(1).default("./data/app.db"),
  },
  runtimeEnv: {
    DATABASE_PATH: process.env.DATABASE_PATH,
  },
  emptyStringAsUndefined: true,
  skipValidation: !!process.env.SKIP_ENV_VALIDATION,
});
