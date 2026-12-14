import { fold, kind, labels, title, type Item } from "./core";
import { teams, manager, type Board, type Job } from "./orchestration";

export type Dot = {
  id: string;
  name: string;
  role: string;
  color: string;
  r: number;
  x: number;
  y: number;
  z: number;
  item?: Item;
  job?: Job;
};
export type Link = { a: string; b: string; why: string };
export type Model = { nodes: Dot[]; edges: Link[]; total: number };
const tau = 2 * Math.PI;
const colors = [
  "#fff2d6",
  "#ffc187",
  "#ff98b7",
  "#c7b5ff",
  "#82ddd3",
  "#f59774",
  "#bddffe",
  "#fffaaa",
  "#dfadb7",
];
function circle(index: number, count: number, r: number, shift = 0) {
  const a = (tau * index) / count + shift;
  return {
    x: r * Math.cos(a),
    y: r * Math.sin(a),
    z: r * Math.sin(a * 3 + 0.6) * 0.32,
  };
}
export const pageSize = 120;
export function hierarchy(board: Board, query: string, page: number): Model {
  const nodes: Dot[] = [],
    edges: Link[] = [];
  function add(
    id: string,
    role: string,
    r: number,
    c: number,
    p: ReturnType<typeof circle>,
    parent?: string,
  ) {
    nodes.push({
      id,
      name: id,
      role,
      color: board.disabled.includes(id) ? "#88777f" : colors[c],
      r,
      ...p,
    });
    if (parent) edges.push({ a: parent, b: id, why: "Hiérarchie" });
  }
  add("Damien", "Propriétaire", 10, 0, { x: 0, y: -30, z: 16 });
  add("CEO Agent", "Coordination", 9, 1, { x: 0, y: 8, z: 0 }, "Damien");
  Object.entries(teams).forEach(([m, agents], i) => {
    const angle = (tau * i) / 10 - Math.PI / 2;
    add(m, "Manager", 6, 2, circle(i, 10, 75, -Math.PI / 2), "CEO Agent");
    agents.forEach((a, k) =>
      add(
        a,
        "Spécialiste",
        4.5,
        4,
        circle(0, 1, 122, angle + 0.45 * ((k + 0.5) / agents.length - 0.5)),
        m,
      ),
    );
  });
  const jobs = board.jobs.filter((j) =>
    fold(
      [j.agent, j.status, j.request, j.id, manager(j.agent)].join(" "),
    ).includes(fold(query)),
  );
  const shown = jobs.slice(page * pageSize, (page + 1) * pageSize);
  const ids = new Set(shown.map((j) => j.id));
  shown.forEach((job, i) => {
    nodes.push({
      id: job.id,
      name: job.request.slice(0, 60) + " · " + job.id.slice(0, 5),
      role: "Mission",
      job,
      r: 5,
      color:
        job.status === "Échouée"
          ? "#ff5252"
          : job.status === "Terminée"
            ? colors[4]
            : colors[1],
      ...circle(i, shown.length, 151, -Math.PI / 2),
    });
    edges.push({ a: job.agent, b: job.id, why: "Affectation" });
    for (const dep of job.deps)
      if (ids.has(dep)) edges.push({ a: dep, b: job.id, why: "Prérequis" });
  });
  return { nodes, edges, total: jobs.length };
}
export const layouts = [
  "Galaxie",
  "Catégories",
  "Chronologie",
  "Neurones",
  "Arbre",
];
export function memory(
  items: Item[],
  query: string,
  filter: number,
  layout: number,
  page: number,
): Model {
  const pool = items.filter(
    (i) =>
      (!filter || (filter === -1 ? !i.source : kind(i) === filter)) &&
      (layout !== 2 || !i.source) &&
      (!query ||
        fold(
          [i.text, i.tags, i.body, i.category, i.goal, i.source].join(" "),
        ).includes(fold(query))),
  );
  if (layout === 2) pool.sort((a, b) => b.date.localeCompare(a.date));
  const list = pool.slice(page * pageSize, (page + 1) * pageSize);
  const n = list.length;
  const nodes = list.map((item, k) => {
    const cat = kind(item),
      t = (k + 0.5) / n;
    const arm = k % 3;
    const angle = (tau * arm) / 3 + t * 4;
    let pos = circle(0, 1, n === 1 ? 0 : 14 + 140 * Math.sqrt(t), angle);
    pos.z = 45 * Math.sin(k * 17);
    if (layout === 1) {
      const center = circle(cat - 1, 8, 105);
      const p = circle(k, Math.max(1, n), 32 * Math.sqrt(t), k * 2.4);
      pos = { x: center.x + p.x, y: center.y + p.y, z: p.z };
    }
    if (layout === 2)
      pos = {
        x: Math.sin(k * 2.4) * 85,
        y: 290 * (t - 0.5),
        z: 60 * Math.cos(k * 2.4),
      };
    if (layout === 3) {
      const a = k * 2.4,
        v = 2 * t - 1,
        r = Math.sqrt(1 - v * v);
      pos = { x: Math.cos(a) * r * 145, y: v * 113, z: Math.sin(a) * r * 110 };
    }
    if (layout === 4) {
      const level = Math.floor(Math.log2(k + 1)),
        width = 2 ** level;
      pos = {
        x: 280 * ((k + 1 - width + 0.5) / width - 0.5),
        y: 135 - (level * 260) / Math.max(1, Math.floor(Math.log2(n))),
        z: 30 * Math.sin(k * 3),
      };
    }
    return {
      id: item.id,
      item,
      name: title(item).slice(0, 65) || labels[cat],
      role: labels[cat],
      color: colors[cat],
      r: n < 15 ? 7 : 4,
      ...pos,
    };
  });
  const edges: Link[] = [];
  const ids = new Set(list.map((i) => i.id));
  const titles = new Map<string, string[]>(),
    tags = new Map<string, string>();
  for (const node of nodes) {
    const key = fold(
      node.item.text
        .split("\n")[0]
        .replace(/^#+\s*/, "")
        .trim(),
    );
    titles.set(key, [...(titles.get(key) || []), node.id]);
  }
  const files = new Map(
    list.filter((i) => i.source).map((i) => [i.source, i.id]),
  );
  for (const i of list) {
    // Match explicit repository paths only. No inferred semantic links.
    for (const path of new Set(
      i.text.match(
        /(?:[.]agents\/skills\/[a-z0-9-]+\/SKILL|Workflows\/[a-z0-9-]+|AGENTS|CODEX|GOALS|Knowledge\/README|Tasks\/README)\.md\b/g,
      ) || [],
    )) {
      const target = files.get(path);
      if (target && i.id !== target)
        edges.push({ a: i.id, b: target, why: "Fichier cité" });
    }
    if (i.goalId && ids.has(i.goalId))
      edges.push({ a: i.id, b: i.goalId, why: "Objectif associé" });
    for (const tag of new Set(
      (i.tags || "")
        .split(/[,;]+/)
        .map((s) => fold(s.trim()))
        .filter(Boolean),
    )) {
      const first = tags.get(tag);
      if (first) edges.push({ a: first, b: i.id, why: "#" + tag });
      else tags.set(tag, i.id);
    }
    for (const ref of (i.text + "\n" + (i.body || "")).matchAll(
      /\[\[([^\]\n]+)\]\]/g,
    )) {
      const match = titles.get(fold(ref[1].split("|")[0].trim()));
      if (match?.length === 1 && match[0] !== i.id)
        edges.push({ a: i.id, b: match[0], why: "Référence Markdown" });
    }
  }
  return { nodes, edges, total: pool.length };
}
