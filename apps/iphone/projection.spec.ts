import { test, expect } from "@playwright/test";
import { project } from "./renderer";
test("Projection et stabilité des positions pendant une rotation complète", () => {
  const points = Array.from({ length: 152 }, (_, k) => ({
    id: String(k),
    name: "",
    role: "",
    x: k,
    y: k / 2,
    z: -k / 3,
    r: 5,
    color: "#ffffff",
  }));
  const camera = { x: 0, y: 0, yaw: 0, pitch: 0, scale: 1 };
  const flat = project(points, camera, true);
  expect(flat[100].x).toEqual(280);
  expect(project(points, { ...camera, yaw: 1, pitch: 1 }, true)).toEqual(flat);
  const start = performance.now();
  let valid = true;
  for (let k = 0; k < 360; k++) {
    const positions = project(
      points,
      { ...camera, yaw: (k * Math.PI) / 180, pitch: Math.sin(k / 30) },
      false,
    );
    if (
      positions.length !== 152 ||
      !positions.every(
        (p, i) =>
          Number.isFinite(p.x + p.y + p.z + p.r) &&
          (!i || p.z >= positions[i - 1].z),
      )
    )
      valid = false;
  }
  console.log(
    "360 projections de 152 points en ms",
    Math.round(performance.now() - start),
  );
  expect(valid).toBe(true);
  expect(
    project(points, { ...camera, yaw: Math.PI / 2 }, false).find(
      (p) => p.id === "100",
    )?.x,
  ).not.toEqual(280);
});
