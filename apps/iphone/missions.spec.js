import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
const button = (page, name) =>
  page.getByRole("button", { name, exact: true }).first();
const click = (page, name) => button(page, name).click();
async function start(page) {
  await page.goto("/");
  await page.getByText("Hors ligne disponible").waitFor();
  await page.getByText("Assistant", { exact: true }).first().click();
}
test("Briefing autorisé, dépendance et historique hors ligne", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await click(page, "＋ Tâche");
  await page.getByLabel("Contenu").fill("Préparer la réunion");
  await click(page, "Enregistrer");
  await page.locator(".entry").getByText("Préparer la réunion").waitFor();
  await start(page);
  await context.setOffline(true);
  await click(page, "Planifier");
  await expect(page.locator(".mission")).toContainText(
    "En attente d’autorisation",
  );
  await page.getByLabel("Workflow").selectOption("deadlines");
  await page.getByLabel("Dépendances").first().check();
  await click(page, "Planifier");
  await expect(page.locator(".mission").first()).toContainText("Bloquée");
  await click(page, "Autoriser");
  await click(page, "Exécuter la file");
  await expect(page.locator(".mission").last()).toContainText(
    "Préparer la réunion",
  );
  await expect(page.locator(".mission").first()).toContainText(
    "En attente d’autorisation",
  );
  await page.reload();
  await page.getByText("Assistant", { exact: true }).first().click();
  await expect(page.locator(".mission").last()).toContainText("Terminée");
});
test("Passerelle manuelle, contrôle du ticket et validation humaine", async ({
  page,
}) => {
  await start(page);
  await page.getByLabel("Workflow").selectOption("codex");
  await page.getByLabel("Consigne pour Codex").fill("Préparer un plan de test");
  await click(page, "Planifier");
  await click(page, "Autoriser");
  page.once("dialog", (d) => d.accept());
  const waiting = page.waitForEvent("download");
  await click(page, "Exporter pour Codex");
  const json = JSON.parse(await readFile(await (await waiting).path(), "utf8"));
  expect(json.guide).toContain("name: writing-plans");
  expect(json.mission).toBe("Préparer un plan de test");
  const result = {
    ...json.modele,
    result: "Résultat de test",
    evidence: "preuve de test",
  };
  const upload = (data) =>
    page.locator("input[type=file]").setInputFiles({
      name: "retour.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(data)),
    });
  await upload({ ...result, ticket: "invalide" });
  await expect(page.getByRole("status")).toContainText("invalides");
  await upload(result);
  await expect(page.locator(".mission strong")).toHaveText("En vérification");
  await click(page, "Valider les preuves");
  await expect(page.locator(".mission strong")).toHaveText("Terminée");
  await expect(page.locator("input[type=file]")).toHaveCount(0);
});
test("Suspension du manager, révocation et annulation", async ({ page }) => {
  await start(page);
  await click(page, "Planifier");
  await click(page, "Autoriser");
  await page.getByText("Équipe et permissions").click();
  await page
    .getByText("Manager Professionnel", { exact: true })
    .first()
    .click();
  const profile = page.getByRole("checkbox", {
    name: "Professionnel",
    exact: true,
  });
  await profile.click();
  await expect(page.locator(".mission strong")).toHaveText("Bloquée");
  await profile.click();
  await expect(page.locator(".mission strong")).toHaveText(
    "En attente d’autorisation",
  );
  await click(page, "Autoriser");
  await click(page, "Retirer l’autorisation");
  await expect(button(page, "Exécuter la file")).toBeDisabled();
  await click(page, "Annuler");
  await expect(page.locator(".mission strong")).toHaveText("Annulée");
});
test("Contrôle réel du catalogue", async ({ page }) => {
  await start(page);
  await page.getByLabel("Workflow").selectOption("audit");
  await click(page, "Planifier");
  await click(page, "Autoriser");
  await click(page, "Exécuter la file");
  await expect(page.locator(".mission pre")).toContainText(
    "47 fiches examinées",
  );
});
test("Commandes explicites et absence de moteur IA", async ({ page }) => {
  await start(page);
  await expect(page.getByText(/IA non connectée/)).toBeVisible();
  const cmd = page.getByLabel("Commande rapide");
  await cmd.fill("invente une réponse");
  await click(page, "Préparer");
  await expect(page.getByRole("status")).toContainText("non reconnue");
  await expect(page.locator(".mission")).toHaveCount(0);
  for (const [command, result] of [
    ["notes planning", "0 note(s)"],
    ["doublons", "0 groupe(s)"],
    ["échéances", "0 échéance(s)"],
  ]) {
    await cmd.fill(command);
    await click(page, "Préparer");
    await click(page, "Planifier");
    await click(page, "Autoriser");
    await click(page, "Exécuter la file");
    await expect(
      page.locator(".mission").first().locator("pre").last(),
    ).toContainText(result);
  }
});
test("Le CEO limite le briefing à trois priorités et isole les blocages", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByText("Tâches", { exact: true }).click();
  page.once("dialog", (d) => d.accept());
  await page.locator("input[type=file]").setInputFiles(
    ["P3", "P2", "P1", "P0", "P0"].map((priority, index) => ({
      name: "action-" + index + ".md",
      mimeType: "text/markdown",
      buffer: Buffer.from(
        "---\ntitle: Action " +
          index +
          "\npriority: " +
          priority +
          "\nstatus: " +
          (index === 4 ? "b" : "n") +
          "\n---\n",
      ),
    })),
  );
  await expect(page.locator(".entry")).toHaveCount(5);
  await page.getByText("Assistant", { exact: true }).click();
  await click(page, "Planifier");
  await click(page, "Autoriser");
  await click(page, "Exécuter la file");
  const output = page.locator(".mission pre");
  await expect(output).toContainText(
    /Action 3[\s\S]*Action 2[\s\S]*Action 1[\s\S]*Blocages · 1[\s\S]*Action 4/,
  );
  await expect(output).not.toContainText("Action 0");
});
