import { test, expect } from "@playwright/test";
import { disconnected, responsesAdapter } from "./adapters";
test("Moteur hors service et annulation avant tout envoi", async () => {
  const ctl = new AbortController();
  const input = { instruction: "test", guide: "texte", signal: ctl.signal };
  expect(disconnected.connected).toBe(false);
  await expect(disconnected.generate(input)).rejects.toThrow("Aucun moteur");
  let calls = 0;
  const engine = responsesAdapter(async () => {
    calls++;
    throw Error("Envoi interdit");
  });
  ctl.abort();
  await expect(engine.generate(input)).rejects.toThrow();
  expect(calls).toBe(0);
});
