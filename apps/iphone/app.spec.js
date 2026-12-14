import { test, expect } from "@playwright/test";
test("Stockage, export et usage sans réseau", async ({ page, context }) => {
  await page.goto("/");
  const click = (s) => page.getByText(s, { exact: true }).click();
  await page.getByText("Hors ligne disponible").waitFor({ timeout: 5000 });
  await click("＋ Tâche");
  await page.locator("textarea").fill("Courses");
  await click("Enregistrer");
  await page.getByRole("checkbox").click();
  await expect(page.getByText("Tout est terminé.")).toBeVisible();
  await click("＋ Note");
  await page.locator("textarea").fill("Idée");
  await click("Enregistrer");
  await page.getByRole("button", { name: "Idée" }).waitFor();
  await context.setOffline(true);
  await page.reload();
  await click("Idée");
  await page.locator("textarea").fill("Voyage");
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
