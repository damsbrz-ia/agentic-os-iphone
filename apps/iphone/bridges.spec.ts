import { test, expect, type Page } from "@playwright/test";
import { handoff, endpoint, readResponse } from "./bridges";
import { zipSync, strToU8 } from "fflate";
async function start(p: Page) {
  await p.goto("/");
  await p.locator(".connections").click();
}
test("URL iOS et Obsidian, contenu isolé", () => {
  for (const mode of ["shortcut", "vault"] as const) {
    const link = new URL(
      handoff(mode, "Test & été", "[[A]] + &overwrite=true #id"),
    );
    expect(link.protocol).toBe(
      mode === "shortcut" ? "shortcuts:" : "obsidian:",
    );
    expect(
      link.searchParams.get(mode === "shortcut" ? "text" : "content"),
    ).toBe("[[A]] + &overwrite=true #id");
    expect(link.searchParams.has("overwrite")).toBe(false);
  }
  for (const s of [
    "http://test.org",
    "https://a:b@test.org",
    "https://test.org/?x=1",
    "https://localhost",
    "https://127.0.0.1",
  ])
    expect(() => endpoint(s)).toThrow();
  expect(() => readResponse({ status: "incomplete" })).toThrow();
});
test.describe("Transport MCP", () => {
  test.use({ serviceWorkers: "block" });
  test("MCP sans appel implicite, consentement, session et pagination", async ({
    page,
  }) => {
    const methods: string[] = [];
    // Intercept the test endpoint in the browser context, including preflights.
    const context = page.context();

    await context.route("https://catalogue.invalid/mcp", async (route) => {
      const req = route.request();
      const headers = {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers":
          "content-type,mcp-protocol-version,mcp-session-id",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Expose-Headers": "Mcp-Session-Id",
        "Mcp-Session-Id": "session-test",
      };
      if (req.method() === "OPTIONS")
        return route.fulfill({ headers, status: 204 });
      const { method, id, params } = req.postDataJSON();
      methods.push(method);
      expect(req.headers().cookie).toBeUndefined();
      if (method !== "initialize")
        expect(req.headers()["mcp-session-id"]).toBe("session-test");
      if (method === "notifications/initialized")
        return route.fulfill({ headers, status: 202 });
      const result =
        method === "initialize"
          ? {
              serverInfo: { name: "Test" },
              protocolVersion: "2025-06-18",
              capabilities: { tools: {} },
            }
          : params.cursor
            ? { tools: [{ name: "second" }] }
            : { tools: [{ name: "premier" }], nextCursor: "next" };
      await route.fulfill({ headers, json: { jsonrpc: "2.0", id, result } });
    });
    await start(page);
    await page.getByLabel("Nom du serveur").fill("Test");
    await page.getByLabel("Adresse MCP").fill("https://catalogue.invalid/mcp");
    await page
      .getByRole("button", { name: "Ajouter sans connexion", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Modifier le profil", exact: true })
      .click();
    await page.getByLabel("Nom du serveur").fill("Nouveau");
    await page
      .getByRole("button", {
        name: "Enregistrer les modifications",
        exact: true,
      })
      .click();
    await expect(page.getByRole("heading", { name: "Nouveau" })).toBeVisible();
    const check = page.getByRole("button", {
      name: "Tester le serveur",
      exact: true,
    });
    page.once("dialog", (d) => d.dismiss());
    await check.click();
    expect(methods).toEqual([]);
    page.once("dialog", (d) => d.accept());
    await check.click();
    await expect(page.getByText(/premier, second/)).toBeVisible();
    expect(methods).toEqual([
      "initialize",
      "notifications/initialized",
      "tools/list",
      "tools/list",
    ]);
    await page.reload();
    await page.locator(".connections").click();
    await expect(page.getByText("Dernier test réussi")).toBeVisible();
    await context.route("https://catalogue.invalid/mcp", (r) =>
      r.fulfill({
        status: 403,
        headers: { "Access-Control-Allow-Origin": "*" },
      }),
    );
    page.once("dialog", (d) => d.accept());
    await check.click();
    await expect(page.getByText(/Échec ·/)).toBeVisible();
    await page.getByText("Oublier", { exact: true }).click();
    await expect(check).toHaveCount(0);
  });
});
test("Briefing hors ligne et import Responses sans exécuter les outils", async ({
  page,
  context,
}) => {
  await page.goto("/#briefing");
  await page.getByText("Hors ligne disponible").waitFor();
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByText(/Priorités du/)).toBeVisible();
  await page.getByText("Guide de configuration iPhone").click();
  await expect(page.getByText("7. Serveurs MCP distants")).toBeVisible();
  await page.getByText("Guide de configuration iPhone").click();
  const json = {
    object: "response",
    model: "fixture",
    status: "completed",
    output: [
      { type: "function_call", name: "ignored" },
      {
        type: "message",
        role: "assistant",
        content: [{ type: "output_text", text: "Texte reçu" }],
      },
    ],
    usage: { total_tokens: 12 },
  };
  await page.getByLabel("Importer une réponse JSON").setInputFiles({
    name: "test.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(json)),
  });
  await expect(page.getByText("Texte reçu")).toBeVisible();
  await expect(page.getByText(/12 jetons/)).toBeVisible();
  await page.getByLabel("Texte à transmettre").fill("Test");
  page.once("dialog", (d) => d.dismiss());
  await page
    .getByRole("button", { name: "Lancer le raccourci", exact: true })
    .click();
  expect(page.url()).toContain("#briefing");
  await page.goto("/#assistant");
  await expect(
    page.getByRole("heading", { name: "Assistant", exact: true }),
  ).toBeVisible();
});
test("Coffre en conflit, conservation des deux versions", async ({ page }) => {
  await start(page);
  await page
    .getByRole("button", { name: "Échanger un coffre ZIP", exact: true })
    .click();
  for (const value of ["A", "B"]) {
    page.once("dialog", (d) => d.accept());
    await page.getByLabel("Importer un coffre").setInputFiles({
      name: value + ".zip",
      mimeType: "application/zip",
      buffer: Buffer.from(zipSync({ "Notes/Sujet.md": strToU8(value) })),
    });
    await page
      .getByText(value === "A" ? /0 conflit/ : /1 conflit/)
      .first()
      .waitFor();
  }
  await expect(page.getByText(/Créer une note · Notes\/Sujet/)).toHaveCount(2);
});
