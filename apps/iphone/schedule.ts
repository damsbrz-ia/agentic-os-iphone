export type Shift = { day: string; time: string; label?: string };
export const pad = (n: number) => String(n).padStart(2, "0");
export const today = () =>
  new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });
export function addDay(day: string, n = 1) {
  return new Date(Date.parse(day + "T12:00Z") + n * 86400000)
    .toISOString()
    .slice(0, 10);
}
export function valid(day: string) {
  try {
    return /^\d{4}-\d\d-\d\d$/.test(day) && addDay(day, 0) === day;
  } catch {
    return false;
  }
}
export function minutes(time: string) {
  if (time === "repos") return 0;
  if (!/^([01]\d|2[0-3]):[0-5]\d-([01]\d|2[0-3]):[0-5]\d$/.test(time))
    return NaN;
  const [a, b, c, d] = time.split(/[:-]/).map(Number);
  return ((c - a) * 60 + d - b + 1440) % 1440 || NaN;
}
export const hours = (m: number) => Math.floor(m / 60) + " h " + pad(m % 60);
const normalize = (s: string) =>
  s.toUpperCase().normalize("NFD").replace(/\p{M}/gu, "");
export function parseRoster(
  raw: string,
  name: string,
  month: string,
  codes: Record<string, string>,
): Shift[] {
  if (!name.trim() || !valid(month + "-01"))
    throw Error("Indique le prénom et le mois du planning.");
  const lines = normalize(raw)
    .split(/\r?\n/)
    .map((x) =>
      x
        .replace(/[|;,]/g, " ")
        .replace(/(\d{1,2})\s*[H:]\s*(\d{2})/g, "$1:$2")
        .replace(/(\d)\s*[-–—]\s*(?=\d)/g, "$1-")
        .trim()
        .split(/\s+/),
    );
  const matches = lines
    .map((l, i) => ({ i, col: l.indexOf(normalize(name.trim())) }))
    .filter((x) => x.col >= 0);
  if (matches.length !== 1)
    throw Error(
      matches.length
        ? "Plusieurs lignes possibles. Garde une seule ligne et ses dates."
        : "Prénom introuvable. Vérifie le texte ou saisis ta ligne.",
    );
  const { i, col } = matches[0];
  const data = lines[i].slice(col + 1);
  const dates = lines
    .slice(0, i)
    .reverse()
    .map((line) =>
      line.filter((t) =>
        /^\d{1,2}(?:[/.\-]\d{1,2}(?:[/.\-]\d{2,4})?)?$/.test(t),
      ),
    )
    .find((r) => r.length === data.length);
  if (!dates || !data.length)
    throw Error(
      "Colonnes ambiguës. Aligne une date par code et indique R pour chaque repos.",
    );
  const seen = new Set<string>();
  return dates.map((s, k) => {
    const [d, m, y] = s.split(/[/.\-]/);
    const day =
      (y ? (y.length === 2 ? "20" + y : y) : month.slice(0, 4)) +
      "-" +
      (m ? pad(+m) : month.slice(5)) +
      "-" +
      pad(+d);
    if (!valid(day) || seen.has(day))
      throw Error(
        "Date invalide ou dupliquée. Vérifie le mois et les colonnes.",
      );
    seen.add(day);
    const v = data[k];
    const time = ["R", "RH", "REPOS", "OFF", "-"].includes(v)
      ? "repos"
      : Object.hasOwn(codes, v)
        ? codes[v]
        : v.replace(/(^|-)(\d):/g, "$10$2:");
    if (!Number.isFinite(minutes(time)))
      throw Error("Code inconnu ou heure invalide pour le " + day + " · " + v);
    return { day, time };
  });
}
export function changes(next: Shift[], prev: Shift[]) {
  return next.map((r) => {
    const before = prev.find((p) => p.day === r.day)?.time || "repos";
    return before === r.time
      ? "Inchangé"
      : r.time === "repos"
        ? "Supprimé"
        : before === "repos"
          ? "Ajouté"
          : "Modifié";
  });
}
export function merge(prev: Shift[], next: Shift[]) {
  return [
    ...prev.filter((p) => !next.some((n) => n.day === p.day)),
    ...next,
  ].sort((a, b) => a.day.localeCompare(b.day));
}
function escape(s: string) {
  return s
    .replace(/\\/g, "\\\\")
    .replace(/[\r\n]+/g, "\\n")
    .replace(/[,;]/g, "\\$&");
}
export function calendarFile(rows: Shift[], sequence = 0) {
  const stamp =
    new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Agentic OS//Planning FR//FR",
    "CALSCALE:GREGORIAN",
    "BEGIN:VTIMEZONE",
    "TZID:Europe/Paris",
    "BEGIN:DAYLIGHT",
    "DTSTART:19960331T020000",
    "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU",
    "TZOFFSETFROM:+0100",
    "TZOFFSETTO:+0200",
    "END:DAYLIGHT",
    "BEGIN:STANDARD",
    "DTSTART:19961027T030000",
    "RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU",
    "TZOFFSETFROM:+0200",
    "TZOFFSETTO:+0100",
    "END:STANDARD",
    "END:VTIMEZONE",
  ];
  for (const r of rows) {
    if (r.time === "repos") continue;
    if (!valid(r.day) || !minutes(r.time)) throw Error("Horaire invalide");
    const [start, end] = r.time.split("-");
    const date = (day: string, t: string) =>
      day.replaceAll("-", "") + "T" + t.replace(":", "") + "00";
    lines.push(
      "BEGIN:VEVENT",
      "UID:" +
        (r.label ? encodeURIComponent(r.label) + "-" + start : "work") +
        "-" +
        r.day +
        "@agentic.local",
      "SEQUENCE:" + sequence,
      "DTSTAMP:" + stamp,
      "DTSTART;TZID=Europe/Paris:" + date(r.day, start),
      "DTEND;TZID=Europe/Paris:" +
        date(end <= start ? addDay(r.day) : r.day, end),
      "SUMMARY:" + escape(r.label || "McDo"),
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR", "");
  const enc = new TextEncoder();
  return lines
    .map((line) => {
      let text = "",
        n = 0;
      for (const c of line) {
        const len = enc.encode(c).length;
        if (n + len > 74) {
          text += "\r\n ";
          n = 1;
        }
        text += c;
        n += len;
      }
      return text;
    })
    .join("\r\n");
}
