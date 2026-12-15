import { test, expect } from "@playwright/test";
import { parseRoster, calendarFile, minutes, changes } from "./schedule";
const codes = { A: "08:15-16:15", B: "17:00-01:30" };
test("Sélection exacte, repos et nuit", () => {
  const rows = parseRoster(
    "01/02 02/02 03/02\nAlexis B A A\nAlex A R B",
    "Alex",
    "2028-02",
    codes,
  );
  expect(rows.map((r) => r.time)).toEqual([codes.A, "repos", codes.B]);
  expect(parseRoster("1 2 3\nAlex A - B", "Alex", "2028-02", codes)).toEqual(
    rows,
  );
  expect(minutes(rows[2].time)).toBe(510);
  const file = calendarFile(rows);
  expect(file).toContain("DTEND;TZID=Europe/Paris:20280204T013000");
  expect(file.match(/BEGIN:VEVENT/g)).toHaveLength(2);
  expect(
    changes(rows, [
      { ...rows[0], time: codes.B },
      { ...rows[1], time: codes.A },
    ]),
  ).toEqual(["Modifié", "Supprimé", "Ajouté"]);
});
test("Ligne absente, homonymes et décalage bloqués", () => {
  for (const t of ["Alexis A B", "Alex A B\nAlex A A", "Alex B"])
    expect(() => parseRoster("1 2\n" + t, "Alex", "2028-02", codes)).toThrow();
});
