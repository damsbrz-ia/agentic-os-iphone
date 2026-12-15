import { test, expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import {
  blank,
  flows,
  agents,
  manager,
  permission,
  plan,
  runQueue,
  packet,
  ready,
  refresh,
  type Flow,
} from "./orchestration";
import { fresh } from "./item";
const click = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true }).first().click();
test("Toutes les règles déterministes et le périmètre des autorisations", () => {
  for (const flow of Object.keys(flows) as Flow[]) {
    if (flow === "codex") continue;
    const b = blank();
    plan(b, flow, "audit", [], "", "");
    const j = b.jobs[0];
    const data = [
      fresh(flows[flow].scope, "audit"),
      fresh(flows[flow].scope, "audit"),
      fresh(8, "audit confidentiel"),
    ];
    expect(runQueue(b, data)).toBe(0);
    permission(j, true);
    refresh(b);
    expect(runQueue(b, data)).toBe(1);
    expect(j.status).toBe("Terminée");
    expect(j.result).not.toContain("confidentiel");
    if (flow === "duplicates") expect(j.result).toContain("2 × audit");
    if (flow === "search") expect(j.result).toContain("2 note");
    expect(runQueue(b, data)).toBe(0);
  }
});
test("Chaque profil, chaque manager, CEO et guide retiré", () => {
  for (const agent of agents) {
    const b = blank(),
      skill = fresh(6, "Guide");
    plan(b, "codex", "demande", [], agent, skill.id);
    const j = b.jobs[0];
    permission(j, true);
    refresh(b);
    for (const name of ["CEO Agent", manager(agent), agent]) {
      b.disabled = [name];
      expect(ready(b, j)).toBe(false);
      expect(() => packet(b, j, skill)).toThrow();
    }
    b.disabled = [];
    expect(() => packet(b, j, { ...skill, enabled: false })).toThrow();
    expect(packet(b, j, skill).profil).toBe(agent);
    expect(() => packet(b, j, skill)).toThrow();
  }
});
test("Conflit entre fenêtres sans perte silencieuse", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await click(page, "＋ Note");
  await page.getByLabel("Contenu").fill("Origine");
  await click(page, "Enregistrer");
  await page.locator("nav").getByText("Notes").click();
  await click(page, "Origine");
  const second = await context.newPage();
  await second.goto("/");
  await second.locator("nav").getByText("Notes").click();
  await click(second, "Origine");
  await second.getByLabel("Contenu").fill("Version conservée");
  await click(second, "Enregistrer");
  await expect(second.getByRole("dialog")).toHaveCount(0);
  await page.getByLabel("Contenu").fill("Brouillon");
  await click(page, "Enregistrer");
  await expect(page.getByRole("alert")).toContainText("Conflit");
  await expect(page.getByLabel("Contenu")).toHaveValue("Brouillon");
  await page.reload();
  await page.locator("nav").getByText("Notes").click();
  await expect(page.locator(".entry")).toContainText("Version conservée");
});
test("Sauvegarde chiffrée, refus du mauvais mot de passe, restauration unique", async ({
  page,
  browser,
}) => {
  const secret = "mot de test uniquement";
  const backup = async (p: Page) => {
    await p.locator("nav").getByText("Espace").click();
    await p.getByText("Sauvegarde des applications personnelles").click();
  };
  await page.goto("/");
  await page.locator(".launcher").click();
  await page.locator(".appGrid").getByText("Documents").click();
  await page.getByLabel("Ajouter un document").setInputFiles({
    name: "exemple.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("Marqueur confidentiel"),
  });
  await page.getByText("exemple.txt · Général").waitFor();
  await backup(page);
  await page.getByLabel(/Mot de passe de sauvegarde/).fill(secret);
  await page.getByLabel("Confirmer pour exporter").fill(secret);
  const wait = page.waitForEvent("download");
  await click(page, "Exporter les applications");
  const buffer = await readFile(await (await wait).path());
  expect(buffer.includes("Marqueur confidentiel")).toBe(false);
  const other = await browser.newPage();
  await other.goto(page.url());
  await backup(other);
  const load = async (word: string) => {
    await other.getByLabel(/Mot de passe de sauvegarde/).fill(word);
    await other.getByLabel("Restaurer un fichier").setInputFiles({
      name: "archive.aos",
      mimeType: "application/octet-stream",
      buffer,
    });
  };
  await load(secret + "x");
  await expect(other.locator(".backup")).toContainText("Échec");
  other.once("dialog", (d) => d.accept());
  await load(secret);
  await expect(other.locator(".backup")).toContainText("restaurées");
  await load(secret);
  await expect(other.locator(".backup")).toContainText(
    "Aucune donnée remplacée",
  );
  await other.reload();
  await other.locator(".launcher").click();
  await other.locator(".appGrid").getByText("Documents").click();
  await other.getByText("exemple.txt · Général").click();
  await expect(other.locator(".personal details")).toContainText(
    "Marqueur confidentiel",
  );
  await other.close();
});
test("Révocation du ticket Codex à la suspension du CEO", async ({ page }) => {
  await page.goto("/#assistant");
  await page.getByLabel("Workflow").selectOption("codex");
  await page.getByLabel("Consigne pour Codex").fill("Test manuel");
  await click(page, "Planifier");
  await click(page, "Autoriser");
  page.once("dialog", (d) => d.accept());
  await click(page, "Exporter pour Codex");
  await expect(page.locator(".mission strong")).toHaveText(
    "En attente de Codex",
  );
  await page.getByText("Équipe et permissions").click();
  const ceo = page.getByRole("checkbox", { name: "CEO Agent", exact: true });
  await ceo.click();
  await expect(ceo).not.toBeChecked();
  await expect(page.locator(".mission strong")).toHaveText("Bloquée");
  await ceo.click();
  await expect(ceo).toBeChecked();
  await expect(page.locator(".mission strong")).toHaveText(
    "En attente d’autorisation",
  );
  await expect(page.getByLabel("Importer le résultat JSON")).toHaveCount(0);
});
