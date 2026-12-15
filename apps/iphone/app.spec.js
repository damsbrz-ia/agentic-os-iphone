import { test, expect } from "@playwright/test";
test("Stockage, export et usage sans réseau", async ({ page, context }) => {
  await page.goto("/");
  const click = (s) => page.getByText(s, { exact: true }).click();
  await page.getByText("Hors ligne disponible").waitFor({ timeout: 5000 });
  await click("＋ Tâche");
  await page.getByLabel("Contenu").fill("Courses");
  await click("Enregistrer");
  await page.getByRole("checkbox").click();
  await expect(page.getByText("Tout est terminé.")).toBeVisible();
  await click("＋ Note");
  await page.getByLabel("Contenu").fill("Idée");
  await click("Enregistrer");
  await page.getByRole("button", { name: "Idée" }).waitFor();
  await context.setOffline(true);
  await page.reload();
  await click("Idée");
  await page.getByLabel("Contenu").fill("Voyage");
  await click("Enregistrer");
  await page.getByRole("button", { name: "Voyage" }).click();
  page.once("dialog", (d) => d.accept());
  await click("Supprimer");
  await expect(page.locator("dialog")).toHaveCount(0);
  await page.reload();
  await expect(page.getByText("Voyage")).toHaveCount(0);
  await click("Tâches");
  await expect(page.getByRole("checkbox")).toBeChecked();
  await click("Courses");
  const download = page.waitForEvent("download");
  await click("Exporter .md");
  expect((await download).suggestedFilename()).toMatch(/md$/);
});
test("Affichage compact et manifeste", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/");
  await page.locator("h1").waitFor();
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(320);
  const manifest = await (
    await page.request.get("/manifest.webmanifest")
  ).json();
  for (const icon of manifest.icons)
    expect((await page.request.get(icon.src)).ok()).toBeTruthy();
});
test("Bibliothèque, idée, priorité et sauvegarde", async ({ page }) => {
  await page.goto("/");
  const click = (t) => page.getByText(t, { exact: true }).first().click();
  await click("Espace");
  await click("Compétences");
  await expect(page.locator(".entry")).toHaveCount(47);
  await page.getByPlaceholder("Rechercher").fill("tdd");
  await expect(page.locator(".entry").first()).toBeVisible();
  await click("Idées");
  await click("＋ Créer");
  await page.getByLabel("Contenu").fill("Réviser");
  await click("Enregistrer");
  await click("Réviser");
  await click("Transformer en tâche");
  await page.getByLabel("Priorité").selectOption("P0");
  await click("Enregistrer");
  await click("Tâches");
  await expect(page.getByText("Réviser", { exact: true })).toBeVisible();
});
test("Tâche YAML et sauvegarde restaurée dans un profil vierge", async ({
  page,
  browser,
}) => {
  await page.goto("/");
  await page.getByText("Tâches", { exact: true }).click();
  const file = {
    name: "suivi.md",
    mimeType: "text/markdown",
    buffer: Buffer.from(
      "---\ntitle: Préparer le bilan\nstatus: s\npriority: P1\ncategory: admin\ncreated_date: 2026-10-12\nestimated_time: 30\n---\n## Détails\nBilan annuel",
    ),
  };
  page.on("dialog", (d) => d.accept());
  const input = page.locator(".upload input[type=file]");
  await input.setInputFiles(file);
  await expect(page.locator(".entry")).toHaveCount(1);
  await input.setInputFiles(file);
  await expect(page.getByRole("status")).toContainText("Aucun nouvel");
  await page.getByPlaceholder("Rechercher").fill("preparer");
  await page.locator(".entry").click();
  await expect(page.getByLabel("Priorité")).toHaveValue("P1");
  const md = page.waitForEvent("download");
  await page.getByText("Exporter .md").click();
  const output = await (await md).path();
  const { readFile } = await import("node:fs/promises");
  const raw = await readFile(output, "utf8");
  expect(raw).toContain("estimated_time: 30");
  expect(raw).toContain("Bilan annuel");
  await page.getByText("Annuler").click();
  await page.getByText("Espace").click();
  const json = page.waitForEvent("download");
  await page.getByText("Sauvegarde JSON").click();
  const other = await browser.newPage();
  await other.goto(page.url());
  await other.getByText("Tâches", { exact: true }).click();
  other.on("dialog", (d) => d.accept());
  await other.locator(".upload input[type=file]").setInputFiles({
    name: "copie.json",
    mimeType: "application/json",
    buffer: await readFile(await (await json).path()),
  });
  await expect(other.locator(".entry")).toContainText("Préparer le bilan");
  await other.close();
});
test("Import invalide atomique et édition des ressources hors ligne", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await page.getByText("Hors ligne disponible").waitFor();
  await context.setOffline(true);
  await page.reload();
  await page.getByText("Espace").click();
  await page.getByRole("button", { name: "Workflows", exact: true }).click();
  await expect(page.locator(".entry")).toHaveCount(11);
  await page.locator(".upload input[type=file]").setInputFiles(
    ["ok.md", "non.json"].map((name) => ({
      name,
      mimeType: "text/plain",
      buffer: Buffer.from("abc"),
    })),
  );
  await expect(page.getByRole("status")).toContainText("refusé");
  await expect(page.locator(".entry")).toHaveCount(11);
  await page.locator(".entry").first().click();
  await page.getByLabel("Contenu").fill("Procédure personnalisée");
  await page.getByText("Enregistrer").click();
  await expect(page.locator("dialog")).toHaveCount(0);
  await page.reload();
  await page.getByText("Espace").click();
  await page.getByRole("button", { name: "Tout", exact: true }).click();
  await page.getByPlaceholder("Rechercher").fill("personnalisee");
  await page.locator(".entry").first().click();
  await expect(page.getByLabel("Contenu")).toHaveValue(
    "Procédure personnalisée",
  );
});
test("Compatibilité avec les données de phase 1", async ({ page }) => {
  await page.goto("/");
  await page.getByText("Hors ligne disponible").waitFor();
  await page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const req = indexedDB.open("agentic-local", 1);
        req.onsuccess = () => {
          const tx = req.result.transaction("items", "readwrite");
          for (const note of [true, false])
            tx.objectStore("items").put({
              id: crypto.randomUUID(),
              date: new Date().toISOString(),
              text: note ? "Ancienne note" : "Ancienne tâche",
              done: false,
              note,
            });
          tx.oncomplete = () => resolve(true);
          tx.onabort = reject;
        };
      }),
  );
  await page.reload();
  await expect(page.getByText("Ancienne note")).toBeVisible();
  await expect(page.getByText("Ancienne tâche")).toBeVisible();
});
test("Un changement de nom conserve le lien avec l’objectif", async ({
  page,
}) => {
  await page.goto("/");
  const click = (s) => page.getByText(s, { exact: true }).first().click();
  const content = page.getByLabel("Contenu");
  await click("Espace");
  await click("＋ Créer");
  await content.fill("Cap A");
  await click("Enregistrer");
  await expect(page.locator(".entry")).toHaveCount(1);
  await page.locator("nav").getByText("Accueil").click();
  await click("＋ Tâche");
  await content.fill("Vérifier");
  await page
    .getByLabel("Objectif", { exact: true })
    .selectOption({ label: "Cap A" });
  await click("Enregistrer");
  await click("Espace");
  await click("Cap A");
  await content.fill("Cap B");
  await click("Enregistrer");
  await click("Accueil");
  await expect(page.locator(".entry")).toContainText("Cap B");
});
test("Création, édition et recherche dans chaque rubrique", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("nav").getByText("Espace").click();
  for (const name of [
    "Notes",
    "Tâches",
    "Objectifs",
    "Idées",
    "Workflows",
    "Compétences",
    "Évaluations",
    "Instructions",
  ]) {
    await page.locator(".groups").getByText(name, { exact: true }).click();
    await page.getByText("＋ Créer").click();
    const content = page.getByLabel("Contenu");
    await content.fill("Fiche témoin " + name);
    await page.getByText("Enregistrer").click();
    await expect(page.locator("dialog")).toHaveCount(0);
    await page.getByPlaceholder("Rechercher").fill("temoin");
    await expect(page.locator(".entry")).toHaveCount(1);
    await page.locator(".entry").click();
    await content.fill("Fiche témoin modifiée " + name);
    await page.getByText("Enregistrer").click();
    await expect(page.locator(".entry")).toContainText("modifiée");
  }
});
