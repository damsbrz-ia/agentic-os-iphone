import { test, expect } from "@playwright/test";
const click = (p, t) => p.getByText(t, { exact: true }).first().click();
test("Mode de secours quand WebGL est indisponible", async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (t, ...a) {
      if (t.includes("webgl")) throw Error("GPU indisponible");
      return original.call(this, t, ...a);
    };
  });
  await page.goto("/");
  await click(page, "Mission Control");
  await expect(page.getByText(/Secours 2D/)).toBeVisible();
  await expect(page.locator(".graph svg circle[data-id]")).toHaveCount(32);
  await page
    .getByLabel("Sélection du point")
    .selectOption({ label: "Planning" });
  await expect(page.locator(".inspector")).toContainText("Briefing du jour");
  await page.locator("nav").getByText("Accueil").click();
  await expect(
    page.getByRole("heading", { name: "Aujourd’hui" }),
  ).toBeVisible();
});
test("Galaxie, références réelles et filtre personnel en 2D", async ({
  page,
}) => {
  await page.goto("/");
  for (const name of ["Projet Orléans", "Piste [[Projet Orléans]]"]) {
    await click(page, "＋ Note");
    await page.getByLabel("Contenu").fill(name);
    await click(page, "Enregistrer");
    await expect(page.locator("dialog")).toHaveCount(0);
  }
  await click(page, "Deuxième cerveau");
  if (await page.getByText("Mode 2D", { exact: true }).isVisible())
    await click(page, "Mode 2D");
  await page.getByLabel("Catégorie").selectOption("-1");
  await expect(page.locator("circle[data-id]")).toHaveCount(2);
  await expect(page.locator(".graph line")).toHaveCount(1);
  await expect(page.locator(".inspector")).toContainText("Référence Markdown");
  for (const k of ["1", "2", "3", "4", "0"])
    await page.getByLabel("Disposition").selectOption(k);
  await page.getByLabel("Rechercher sur la carte").fill("piste");
  await expect(page.locator("circle[data-id]")).toHaveCount(1);
  await expect(page.locator(".graph line")).toHaveCount(0);
  await click(page, "Ouvrir la fiche");
  await page.getByLabel("Contenu").fill("Sans relation");
  await click(page, "Enregistrer");
  await expect(
    page.getByText("Aucun élément dans cette sélection."),
  ).toBeVisible();
  await page.getByLabel("Rechercher sur la carte").fill("");
  await expect(page.locator(".graph line")).toHaveCount(0);
});
test("Perte et reprise du contexte 3D, conservation de la sélection", async ({
  page,
}) => {
  await page.goto("/");
  await click(page, "Mission Control");
  const canvas = page.locator(".graph canvas");
  await expect(canvas).toBeVisible();
  await page
    .getByLabel("Sélection du point")
    .selectOption({ label: "Mémoire" });
  const lost = await canvas.evaluate((c) => {
    const ext = c.getContext("webgl").getExtension("WEBGL_lose_context");
    if (!ext) return false;
    ext.loseContext();
    return true;
  });
  expect(lost).toBeTruthy();
  await expect(page.getByText(/Secours 2D/)).toBeVisible();
  await expect(page.locator(".inspector h2")).toHaveText("Mémoire");
  await click(page, "Réessayer la 3D");
  await expect(canvas).toBeVisible();
  await expect(page.locator(".inspector h2")).toHaveText("Mémoire");
  await page.getByLabel("Zoomer", { exact: true }).click();
  await expect(page.locator(".graph span")).toContainText("130 %");
});
test("Une mission réelle apparaît avec son journal et son affectation", async ({
  page,
}) => {
  await page.goto("/");
  await click(page, "Assistant");
  await click(page, "Planifier");
  await expect(page.locator(".hero strong")).toHaveText("Validation requise");
  await page.locator("nav").getByText("Accueil").click();
  await click(page, "Mission Control");
  await expect(
    page.getByLabel("Sélection du point").locator("option"),
  ).toHaveCount(33);
  await page.getByLabel("Sélection du point").selectOption({ index: 32 });
  await click(page, "Rejouer l’affectation");
  await expect(page.locator(".trace")).toHaveCount(1);
  await expect(page.locator(".inspector")).toContainText(
    "En attente d’autorisation",
  );
  await expect(page.locator(".inspector")).toContainText(
    "CEO Agent → Manager Professionnel",
  );
});
for (const [width, height] of [
  [402, 874],
  [440, 956],
]) {
  test(
    "Navigation tactile, préférences et mode réduit " + width,
    async ({ browser }) => {
      const page = await browser.newPage({
        viewport: { width, height },
        deviceScaleFactor: 3,
        hasTouch: true,
        isMobile: true,
        colorScheme: "dark",
        reducedMotion: "reduce",
      });
      await page.goto("http://127.0.0.1:4173/");
      await page.getByText("Hors ligne disponible").waitFor();
      await expect(page.locator(".hero")).toContainText("Veille");
      const orb = page.locator(".orb");
      await orb.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() =>
              requestAnimationFrame(() => resolve(true)),
            ),
          ),
      );
      // Measure actual repaints instead of comparing browser-specific GPU readbacks.
      const moving = await orb.evaluate((c) => {
        const ctx = c.getContext("2d");
        const clear = ctx.clearRect.bind(ctx);
        c.repaints = 0;
        ctx.clearRect = (...args) => {
          c.repaints++;
          return clear(...args);
        };
        return {
          reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
          painted: ctx.getImageData(160, 160, 1, 1).data[3] > 0,
        };
      });
      expect(moving).toEqual({ reduced: true, painted: true });
      await click(page, "Personnaliser");
      await page.getByLabel("Objectifs", { exact: true }).uncheck();
      await expect(page.locator(".metrics")).not.toContainText("Objectifs");
      expect(
        await orb.evaluate(async (c) => {
          for (let i = 0; i < 8; i++)
            await new Promise((r) => requestAnimationFrame(r));
          return c.repaints;
        }),
      ).toBe(0);
      await page.reload();
      await expect(page.locator(".metrics")).not.toContainText("Objectifs");
      await page.getByText("Mission Control", { exact: true }).tap();
      await page.getByText("Mode 2D", { exact: true }).tap();
      await page.getByText("Galaxie", { exact: true }).first().tap();
      await expect(page.locator(".graph svg circle[data-id]")).toHaveCount(69);
      expect(await page.evaluate(() => document.body.scrollWidth)).toBe(width);
      await page.close();
    },
  );
}
test("Le refus du micro conserve les commandes locales", async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      throw new Error("refus");
    };
  });
  await page.goto("/");
  await click(page, "Assistant");
  await click(page, "Tester le micro");
  await expect(page.locator(".mic")).toContainText("refusé");
  await expect(page.getByText("Planifier", { exact: true })).toBeEnabled();
});
