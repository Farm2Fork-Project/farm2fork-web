import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { expect, test } from "vitest";

test("Docker dependency stage caches the pnpm store and installs from the frozen lockfile", async () => {
  const dockerfile = await readFile(resolve(process.cwd(), "Dockerfile"), "utf8");

  expect(dockerfile).toContain(
    "--mount=type=cache,id=farm2fork-web-pnpm-store,target=/pnpm/store",
  );
  expect(dockerfile).toContain(
    "pnpm install --frozen-lockfile --store-dir=/pnpm/store",
  );
});
