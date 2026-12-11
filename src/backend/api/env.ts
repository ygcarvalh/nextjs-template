import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

export const backendEnv = createEnv({
  server: {
    API_URL: z.url(),
    API_TIMEOUT_MS: z.coerce.number().int().positive().default(10_000),
  },
  runtimeEnv: {
    API_URL: process.env.API_URL,
    API_TIMEOUT_MS: process.env.API_TIMEOUT_MS,
  },
  emptyStringAsUndefined: true,
  skipValidation: !!process.env.SKIP_ENV_VALIDATION,
});
