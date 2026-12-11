export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") {
    return;
  }

  const [{ logger }, { metrics }] = await Promise.all([
    import("@/lib/logger"),
    import("@/lib/metrics"),
  ]);

  metrics();
  logger.info({ event: "server.start" });

  const { env } = await import("@/env");
  if (env.SEED_DEMO_DATA && env.NODE_ENV !== "production") {
    const { seedDemoData } = await import("@/backend/seed");
    await seedDemoData();
    logger.info({ event: "demo.seeded" });
  }
}
