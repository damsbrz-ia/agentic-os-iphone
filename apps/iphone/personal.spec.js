import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { zipSync, strToU8, unzipSync } from "fflate";
const click = (p, t) =>
  p.getByRole("button", { name: t, exact: true }).first().click();
const app = (p, t) =>
  p.locator(".appGrid").getByText(t, { exact: true }).click();
async function start(p) {
  await p.goto("/");
  await p.getByText("Hors ligne disponible").waitFor();
  await p.locator(".launcher").click();
  await p.getByLabel("Prénom à rechercher").fill("Alex");
  await p.getByLabel("Mois de référence").fill("2028-02");
}
function pdf() {
  const lines = [
    "01/02/2028   02/02/2028",
    "Alexis    S    S",
    "Alex    O    C",
  ];
  const stream = lines
    .map(
      (l, i) => "BT /F1 14 Tf 50 " + (600 - i * 30) + " Td (" + l + ") Tj ET",
    )
    .join("\n");
  let doc = "%PDF-1.4\n";
  const offsets = [];
  for (const value of [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Count 1 /Kids [3 0 R] >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    "<< /Length " + stream.length + " >>\nstream\n" + stream + "\nendstream",
  ]) {
    offsets.push(doc.length);
    doc += offsets.length + " 0 obj\n" + value + "\nendobj\n";
  }
  const pos = doc.length;
  doc +=
    "xref\n0 6\n0000000000 65535 f \n" +
    offsets.map((v) => String(v).padStart(10, "0") + " 00000 n \n").join("") +
    "trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n" +
    pos +
    "\n%%EOF";
  return Buffer.from(doc);
}
test("PDF local, validation, modification et ICS", async ({
  page,
  context,
}) => {
  await start(page);
  await context.setOffline(true);
  await page.getByLabel("Importer le planning").setInputFiles({
    name: "test.pdf",
    mimeType: "application/pdf",
    buffer: pdf(),
  });
  await expect(page.getByText("Comparaison avant validation")).toBeVisible({
    timeout: 10000,
  });
  await expect(page.getByText("Valider mon planning")).toBeDisabled();
  await expect(page.getByText("Exporter pour Calendrier Apple")).toHaveCount(0);
  await page.getByRole("checkbox", { name: /vérifié/ }).check();
  await click(page, "Valider mon planning");
  await page.getByText("Versions validées").waitFor();
  const wait = page.waitForEvent("download");
  page.once("dialog", (d) => d.accept());
  await click(page, "Exporter pour Calendrier Apple");
  const ics = await readFile(await (await wait).path(), "utf8");
  expect(ics).toContain("20280203T013000");
  expect(ics).not.toContain("Alex");
  await page.getByLabel("Texte du planning").fill("01 02 03\nAlex S R O");
  await click(page, "Analyser ma ligne");
  await expect(page.locator(".change").first()).toContainText("Modifié");
  await expect(page.getByText(/Supprimé/)).toBeVisible();
  await expect(
    page.locator(".change strong").filter({ hasText: /Ajouté/ }),
  ).toBeVisible();
  await app(page, "Calendrier");
  await page.getByLabel("Mois affiché").fill("2028-02");
  await expect(page.getByText(/de travail planifiées/)).toContainText(
    "19 h 00",
  );
});
test("OCR image en français sans réseau", async ({ page, context }) => {
  await start(page);
  await context.setOffline(true);
  const png = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 1150;
    c.height = 340;
    const x = c.getContext("2d");
    x.fillStyle = "white";
    x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = "black";
    x.font = "54px sans-serif";
    x.fillText("01/02/2028    02/02/2028", 40, 100);
    x.fillText("Alex    08:15-16:15    17:00-01:30", 40, 220);
    return c.toDataURL().split(",")[1];
  });
  await page.getByLabel("Importer le planning").setInputFiles({
    name: "test.png",
    mimeType: "image/png",
    buffer: Buffer.from(png, "base64"),
  });
  await expect(page.getByLabel("Texte du planning")).toHaveValue(/Alex/i, {
    timeout: 18000,
  });
  const source = page.getByLabel("Texte du planning");
  const raw = await source.inputValue();
  if (raw.includes("0O8:15")) {
    await expect(page.getByRole("alert")).toContainText("Code inconnu");
    await expect(page.getByText("Valider mon planning")).toHaveCount(0);
    await source.fill(raw.replace("0O8:15", "08:15"));
    await click(page, "Analyser ma ligne");
  }
  await expect(page.getByText("Comparaison avant validation")).toBeVisible();
  await expect(page.locator(".change").first()).toContainText("08:15-16:15");
});
test("Activité, objectif, projet et recherche", async ({ page }) => {
  await start(page);
  await app(page, "Calendrier");
  await page.getByLabel("Intitulé").fill("Lecture");
  await click(page, "Valider l’activité");
  await expect(page.locator(".personal article")).toContainText("Lecture");
  await app(page, "Objectifs");
  await click(page, "Nouvel objectif");
  await page.getByLabel("Contenu").fill("Apprendre");
  await click(page, "Enregistrer");
  await expect(page.locator("dialog")).toHaveCount(0);
  await app(page, "Projets");
  await page.getByLabel("Nom du projet").fill("Étude locale");
  await page
    .getByLabel("Objectif associé")
    .selectOption({ label: "Apprendre" });
  await click(page, "Enregistrer le projet");
  await expect(page.locator(".personal article")).toContainText("Apprendre");
  await app(page, "Recherche");
  await page.getByLabel("Recherche globale").fill("etude locale");
  await expect(page.locator(".personal summary")).toContainText("Étude locale");
});
test("Documents, comparaison et ajout au cerveau", async ({ page }) => {
  await start(page);
  await app(page, "Documents");
  const input = page.getByLabel("Ajouter un document");
  for (const name of ["matin", "soir"]) {
    await input.setInputFiles({
      name: name + ".txt",
      mimeType: "text/plain",
      buffer: Buffer.from("Réunion " + name),
    });
    await page.getByText(name + ".txt · Général").waitFor();
  }
  await page.getByLabel("Comparer avec").selectOption({ label: "matin.txt" });
  await clickSummary(page, "soir.txt");
  await expect(page.locator(".personal details").first()).toContainText(
    "+ Réunion soir",
  );
  await click(page, "Ajouter au cerveau");
  await click(page, "Enregistrer");
  await expect(page.locator("dialog")).toHaveCount(0);
  await page.locator("nav").getByText("Notes").click();
  await expect(page.locator(".entry")).toContainText("Réunion soir");
});
async function clickSummary(p, t) {
  await p.locator(".personal summary").filter({ hasText: t }).first().click();
}
test("Contacts et confirmation avant action externe", async ({ page }) => {
  await start(page);
  await app(page, "Communication");
  await page.getByLabel("Contact", { exact: true }).fill("Exemple");
  await page.getByLabel("Adresse mail").fill("demo@example.invalid");
  await click(page, "Enregistrer le contact");
  await expect(page.getByText("Exemple", { exact: true })).toBeVisible();
  const prompt = page.waitForEvent("dialog");
  const action = click(page, "Mail");
  const dialog = await prompt;
  expect(dialog.message()).toContain("demo@example.invalid");
  await dialog.dismiss();
  await action;
  expect(page.url()).toMatch(/127.0.0.1/);
});
test("Coffre Markdown et pièces jointes", async ({ page }) => {
  await start(page);
  await app(page, "Obsidian");
  const note = "---\ntags: [exemple]\n---\n[[Sujet]]";
  const zip = zipSync({
    "Notes/A.md": strToU8(note),
    "Notes/test.png": new Uint8Array([0]),
  });
  page.once("dialog", (d) => d.accept());
  await page.getByLabel("Importer un coffre").setInputFiles({
    name: "test.zip",
    mimeType: "application/zip",
    buffer: Buffer.from(zip),
  });
  await page.getByText("Créer une note · Notes/A.md").waitFor();
  const pending = page.waitForEvent("download");
  await click(page, "Exporter le coffre et les notes");
  const result = unzipSync(await readFile(await (await pending).path()));
  expect(Buffer.from(result["Notes/A.md"]).toString()).toBe(note);
  expect(result["Notes/test.png"].length).toBe(1);
});
