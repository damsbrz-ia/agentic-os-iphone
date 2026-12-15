import { test, expect } from "@playwright/test";
test("Sept widgets, noyau et sauvegardes sans réseau", async ({
  page,
  context,
}) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await page.getByText("Hors ligne disponible").waitFor();
  await context.setOffline(true);
  for (const [index, name] of [
    "Calendrier",
    "Objectifs",
    "Mission Control",
    "Mission Control",
    "Assistant",
    "Assistant",
    "Intégrations",
  ].entries()) {
    await page.locator(".metrics button").nth(index).click();
    await expect(
      page.getByRole("heading", { name, exact: true }).first(),
    ).toBeVisible();
    await page.locator("nav").getByText("Accueil").click();
  }
  await page.locator(".hero").click();
  await expect(
    page.getByRole("heading", { name: "Assistant", exact: true }),
  ).toBeVisible();
  await page.locator("nav").getByText("Accueil").click();
  await page.getByText("Disponibilité et confidentialité").click();
  await page.getByRole("button", { name: "Sauvegarder mes données" }).click();
  await expect(page.locator(".backup")).toBeVisible();
  expect(errors).toEqual([]);
});
