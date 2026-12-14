import { sources } from "./catalog";
import { parse, stringify } from "yaml";
export const labels = [
  "Accueil",
  "Tâches",
  "Notes",
  "Objectifs",
  "Idées",
  "Workflows",
  "Compétences",
  "Évaluations",
  "Instructions",
];
export type Item = {
  id: string;
  note: boolean;
  text: string;
  done: boolean;
  date: string;
  kind?: number;
  body?: string;
  priority?: string;
  due?: string;
  goal?: string;
  goalId?: string;
  category?: string;
  status?: string;
  tags?: string;
  enabled?: boolean;
  source?: string;
  meta?: string;
  history?: string[];
};
export const kind = (i: Item) => i.kind ?? (i.note ? 2 : 1);
export function fresh(k: number, text = ""): Item {
  return {
    id: crypto.randomUUID(),
    date: new Date().toISOString(),
    text,
    note: k === 2,
    kind: k,
    done: false,
  };
}
export const fold = (s: string) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
export const catalog = Object.entries(sources).map(([key, text]) => {
  const source = key.slice(6);
  const k = source.startsWith(".agents/")
    ? 6
    : source.startsWith("Workflows/")
      ? 5
      : source.startsWith("Evals/")
        ? 7
        : 8;
  return { ...fresh(k, text), source, id: "ref:" + source };
});
export function title(i: Item) {
  return (
    (kind(i) === 6 ? i.text.match(/^name:\s*(.+)$/m)?.[1] : null) ||
    i.source ||
    i.text.split("\n")[0]
  );
}
export function markdown(i: Item) {
  if (kind(i) !== 1) return i.text;
  const date = new Date(i.date).toLocaleDateString("sv-SE", {
    timeZone: "Europe/Paris",
  });
  const fields = {
    ...JSON.parse(i.meta || "{}"),
    title: i.text,
    category: i.category || "personal",
    priority: i.priority || "P2",
    status: i.done ? "d" : i.status || "n",
    created_date: date,
    due_date: i.due || undefined,
    goal: i.goal || undefined,
    tags: i.tags || undefined,
  };
  return (
    "---\n" +
    stringify(fields) +
    "---\n" +
    (i.body ??
      "# " +
        i.text +
        "\n\n## Context\n" +
        (i.goal || "") +
        "\n\n## Next Actions\n\n## Progress Log\n- " +
        date +
        " Création sur iPhone.")
  );
}
export function download(i?: Item, items: Item[] = []) {
  const link = document.createElement("a");
  const content = i
    ? markdown(i)
    : JSON.stringify({ format: "agentic-iphone/2", items }, null, 2);
  link.href = URL.createObjectURL(
    new Blob([content], { type: i ? "text/plain" : "application/json" }),
  );
  link.download = i
    ? i.source?.split("/").pop() ||
      [
        "",
        "task",
        "note",
        "GOALS",
        "BACKLOG",
        "workflow",
        "SKILL",
        "eval",
        "instructions",
      ][kind(i)] + ".md"
    : "agentic-local.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
function check(v: unknown): asserts v is Item {
  if (!v || typeof v !== "object") throw Error();
  const i = v as Item;
  if (
    typeof i.text !== "string" ||
    !i.text.trim() ||
    typeof i.id !== "string" ||
    !i.id ||
    typeof i.done !== "boolean" ||
    typeof i.note !== "boolean" ||
    typeof i.date !== "string" ||
    !Number.isFinite(Date.parse(i.date)) ||
    !Number.isInteger(kind(i)) ||
    kind(i) < 1 ||
    kind(i) > 8
  )
    throw Error();
  for (const key of [
    "body",
    "priority",
    "due",
    "goal",
    "goalId",
    "category",
    "status",
    "tags",
    "source",
    "meta",
  ] as const)
    if (i[key] !== undefined && typeof i[key] !== "string") throw Error();
  if (
    i.history !== undefined &&
    (!Array.isArray(i.history) || i.history.some((x) => typeof x !== "string"))
  )
    throw Error();
  if (
    i.note !== (kind(i) === 2) ||
    Boolean(i.source) !== i.id.startsWith("ref:")
  )
    throw Error();
  if (i.meta) {
    const m = JSON.parse(i.meta);
    if (!m || typeof m !== "object" || Array.isArray(m)) throw Error();
  }
  if (
    i.id.startsWith("ref:") &&
    !catalog.some(
      (x) => x.id === i.id && x.source === i.source && kind(x) === kind(i),
    )
  )
    throw Error();
}
export async function decode(file: File, k: number) {
  if (file.size > 16000000 && !/\.json$/i.test(file.name)) throw Error();
  const raw = await file.text();
  if (!raw.trim()) throw Error();
  if (/\.json$/i.test(file.name)) {
    const data = JSON.parse(raw);
    if (data?.format === "agentic-iphone/2") {
      if (!Array.isArray(data.items)) throw Error();
      const rows: Item[] = data.items;
      rows.forEach(check);
      if (new Set(rows.map((i) => i.id)).size !== rows.length) throw Error();
      return rows;
    }
    if (k !== 7) throw Error();
  }
  const i = fresh(k, raw);
  if (k === 1) {
    const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)([\s\S]*)$/);
    if (!match) {
      if (raw.startsWith("---")) throw Error();
      i.text = file.name.replace(/\.md$/i, "");
      i.body = raw;
    } else {
      const m = parse(match[1], { maxAliasCount: 0 });
      Object.assign(i, {
        text: m.title,
        body: match[2],
        meta: JSON.stringify(m),
        priority: m.priority,
        category: m.category,
        due: m.due_date || "",
        goal: m.goal || "",
        tags: Array.isArray(m.tags) ? m.tags.join(", ") : m.tags || "",
        done: m.status === "d",
        status: m.status === "d" ? "n" : m.status || "n",
      });
      if (m.created_date) i.date = new Date(m.created_date).toISOString();
      if (
        !/^P[0-3]$/.test(i.priority || "P2") ||
        !/^([nsb])$/.test(i.status || "")
      )
        throw Error();
    }
  }
  check(i);
  return [i];
}
