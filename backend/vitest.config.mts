import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // No token: tests never call airportdb.io.
    env: { DATABASE_URL: "file:./test.db", AIRPORTDB_API_TOKEN: "" },
    globalSetup: "./test/setup.ts",
    fileParallelism: false,
  },
});
