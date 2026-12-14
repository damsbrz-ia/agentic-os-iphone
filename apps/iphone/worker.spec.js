import { test, expect } from "@playwright/test";
import { readFile, readdir } from "node:fs/promises";

test("Le serveur livre les fichiers de production et le repli SPA", async ({
  request,
}) => {
  const index = await readFile("dist/index.html", "utf8");
  for (const name of await readdir("dist", {
    recursive: true,
    withFileTypes: true,
  })) {
    if (!name.isFile() || name.name.startsWith("_")) continue;
    const path = name.parentPath + "/" + name.name;
    const response = await request.get(
      name.name === "index.html" ? "/" : path.slice(4),
    );
    expect(response.status(), path).toBe(200);
    expect(
      (await response.body()).equals(await readFile(path)),
      path,
    ).toBeTruthy();
  }
  const fallback = await request.get("/espace/notes", {
    headers: { Accept: "text/html", "Sec-Fetch-Mode": "navigate" },
  });
  expect(await fallback.text()).toBe(index);
  if (process.env.TEST_WORKER) {
    const sw = await request.get("/sw.js");
    expect(sw.headers()["cache-control"]).toContain("no-cache");
    expect(
      (await request.get("/")).headers()["content-security-policy"],
    ).toContain("frame-ancestors 'none'");
  }
});
