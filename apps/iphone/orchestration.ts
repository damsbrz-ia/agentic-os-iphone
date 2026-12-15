import { fold, kind, type Item } from "./item";

export const teams: Record<string, string[]> = {
  Personnel: ["Calendrier", "Achats", "Gestion des dépenses"],
  Professionnel: ["Planning", "Documents"],
  Développement: ["Développement web", "Codex"],
  Recherche: ["Recherche Internet", "Immobilier", "Veille"],
  Organisation: ["Analyse de données", "Optimisation"],
  Communication: ["Mails", "Création de contenu", "Rédaction"],
  Projets: ["Contrôle qualité"],
  Connaissances: ["Mémoire", "Obsidian"],
  Automatisation: ["Notifications"],
  Sécurité: ["Cybersécurité"],
};
export const agents = Object.values(teams).flat();
export const manager = (agent: string) =>
  Object.keys(teams).find((t) => teams[t].includes(agent))!;
export const flows = {
  briefing: {
    label: "Briefing du jour",
    agent: "Planning",
    access: "Lire les tâches et leurs objectifs",
    scope: 1,
    guide: "daily-standup",
  },
  deadlines: {
    label: "Échéances et retards",
    agent: "Calendrier",
    access: "Lire les tâches et leurs dates",
    scope: 1,
    guide: "weekly-review",
  },
  search: {
    label: "Rechercher dans les notes",
    agent: "Mémoire",
    access: "Lire les notes et les étiquettes",
    scope: 2,
    guide: "problem-structuring",
  },
  duplicates: {
    label: "Idées en double",
    agent: "Optimisation",
    access: "Lire les idées du backlog",
    scope: 4,
    guide: "backlog-processing",
  },
  audit: {
    label: "Vérifier le catalogue",
    agent: "Contrôle qualité",
    access: "Lire les compétences",
    scope: 6,
    guide: "verification",
  },
  codex: {
    label: "Mission Codex manuelle",
    agent: "Codex",
    access: "Exporter la consigne et le guide choisis",
    scope: 0,
    guide: "writing-plans",
  },
};
export type Flow = keyof typeof flows;
type Status =
  | "En attente"
  | "Planifiée"
  | "En cours"
  | "Bloquée"
  | "En attente d’autorisation"
  | "En vérification"
  | "Terminée"
  | "Échouée"
  | "Annulée"
  | "En attente de Codex";
export type Job = {
  id: string;
  flow: Flow;
  agent: string;
  request: string;
  deps: string[];
  status: Status;
  allowed: boolean;
  tries: number;
  skill: string;
  ticket?: string;
  result?: string;
  log: { at: string; event: string }[];
};
export type Board = { revision: number; jobs: Job[]; disabled: string[] };
export const blank = (): Board => ({ revision: 0, jobs: [], disabled: [] });
export const finished = (j: Job) => ["Terminée", "Annulée"].includes(j.status);
export function record(j: Job, event: string, status?: Status) {
  if (status) j.status = status;
  j.log.push({
    at: new Date().toISOString(),
    event: (status ? status + " · " : "") + event,
  });
}
export function ready(b: Board, j: Job) {
  return (
    ![j.agent, manager(j.agent), "CEO Agent"].some((x) =>
      b.disabled.includes(x),
    ) &&
    j.deps.every((id) =>
      b.jobs.some((p) => p.id === id && p.status === "Terminée"),
    )
  );
}
export function refresh(b: Board) {
  for (const j of b.jobs) {
    if (
      finished(j) ||
      ["Échouée", "En vérification", "En attente de Codex"].includes(j.status)
    )
      continue;
    const next = !ready(b, j)
      ? "Bloquée"
      : !j.allowed
        ? "En attente d’autorisation"
        : "Planifiée";
    if (j.status !== next)
      record(
        j,
        next === "Bloquée"
          ? "Dépendance ou profil indisponible"
          : flows[j.flow].access,
        next,
      );
  }
}
export function plan(
  b: Board,
  flow: Flow,
  request: string,
  deps: string[],
  agent: string,
  skill: string,
) {
  if (
    !deps.every((id) =>
      b.jobs.some((p) => p.id === id && !["Annulée"].includes(p.status)),
    )
  )
    throw Error("Dépendance indisponible.");
  if (!request.trim() && ["search", "codex"].includes(flow))
    throw Error("Précise ta demande.");
  const target = flow === "codex" ? agent : flows[flow].agent;
  if (!agents.includes(target)) throw Error("Profil inconnu.");
  const j: Job = {
    flow,
    id: crypto.randomUUID(),
    request: request.trim() || flows[flow].label,
    deps,
    agent: target,
    skill,
    allowed: false,
    status: "En attente",
    tries: 0,
    log: [],
  };
  record(j, "Demande enregistrée", "En attente");
  record(j, "CEO Agent → Manager " + manager(target) + " → " + target);
  b.jobs.unshift(j);
  refresh(b);
}
export function permission(j: Job, grant: boolean) {
  if (finished(j) || (j.tries >= 3 && grant))
    throw Error("Mission close ou limite atteinte.");
  j.allowed = grant;
  j.ticket = undefined;
  j.result = undefined;
  record(
    j,
    grant ? "Autorisation accordée pour une tentative" : "Autorisation retirée",
    "En attente",
  );
}
export function calculate(
  j: Pick<Job, "flow" | "request">,
  rows: Item[],
  today: string,
) {
  const order = (a: Item, b: Item) =>
    (a.due || "z").localeCompare(b.due || "z");
  const active = rows.filter((i) => !i.done);
  const task = (i: Item) =>
    [i.priority || "P2", i.text, i.due, i.goal].filter(Boolean).join(" · ");
  switch (j.flow) {
    case "briefing": {
      const blocked = active.filter((i) => i.status === "b");
      const top = active
        .filter((i) => i.status !== "b")
        .sort(
          (a, b) =>
            (a.priority || "P2").localeCompare(b.priority || "P2") ||
            order(a, b),
        )
        .slice(0, 3);
      return [
        "Priorités du " + today,
        ...top.map(task),
        "Tâches ouvertes · " +
          active.length +
          " — Blocages · " +
          blocked.length,
        ...blocked.slice(0, 3).map(task),
      ];
    }
    case "deadlines": {
      const dated = active.filter((i) => i.due).sort(order);
      return [
        dated.length +
          " échéance(s) · " +
          dated.filter((i) => i.due! < today).length +
          " en retard",
        ...dated.slice(0, 20).map(task),
      ];
    }
    case "search": {
      const hits = rows.filter((i) =>
        fold(i.text + " " + (i.tags || "")).includes(fold(j.request)),
      );
      return [
        hits.length + " note(s) trouvée(s)",
        ...hits.slice(0, 20).map((i) => i.text.slice(0, 200)),
      ];
    }
    case "duplicates": {
      const counts = new Map<string, number>();
      for (const i of rows) {
        const key = fold(i.text.trim()).replace(/\s+/g, " ");
        counts.set(key, (counts.get(key) || 0) + 1);
      }
      const matches = [...counts].filter(([, n]) => n > 1);
      return [
        matches.length + " groupe(s) de doublons",
        ...matches.slice(0, 20).map(([k, n]) => n + " × " + k),
      ];
    }
    case "audit": {
      const bad = rows.filter(
        (i) =>
          !/^name:\s*\S/m.test(i.text) || !/^description:\s*\S/m.test(i.text),
      );
      return [
        rows.length +
          " fiches examinées · " +
          bad.length +
          " sans nom ou description",
        ...bad.slice(0, 20).map((i) => i.source || i.id),
      ];
    }
    default:
      throw Error("Le traitement Codex est manuel.");
  }
}
export function runQueue(b: Board, items: Item[]) {
  refresh(b);
  const start = performance.now();
  let count = 0;
  for (const j of [...b.jobs].reverse()) {
    if (count >= 10 || performance.now() - start > 2000) break;
    if (
      j.flow === "codex" ||
      !ready(b, j) ||
      !j.allowed ||
      j.status !== "Planifiée" ||
      j.tries >= 3
    )
      continue;
    count++;
    j.tries++;
    j.allowed = false;
    const t = performance.now();
    try {
      const f = flows[j.flow];
      record(
        j,
        "Manager " + manager(j.agent) + " · " + j.agent + " · " + f.guide,
        "En cours",
      );
      const rows = items.filter((i) => kind(i) === f.scope);
      if (
        rows.length > 5000 ||
        rows.reduce((n, i) => n + i.text.length, 0) > 3000000
      )
        throw Error("Volume local trop important.");
      const today = new Date().toLocaleDateString("sv-SE", {
        timeZone: "Europe/Paris",
      });
      const output = calculate(j, rows, today).join("\n");
      record(
        j,
        "Contrôle du résultat sur " + rows.length + " entrée(s)",
        "En vérification",
      );
      if (
        !output.trim() ||
        output.length > 50000 ||
        output !== calculate(j, rows, today).join("\n")
      )
        throw Error("Résultat incohérent ou trop long.");
      if (performance.now() - t > 2000) throw Error("Délai dépassé.");
      j.result = output;
      record(
        j,
        "Contrôle de reproductibilité réussi · " +
          Math.round(performance.now() - t) +
          " ms",
        "Terminée",
      );
    } catch (e) {
      record(j, (e as Error).message, "Échouée");
    }
    refresh(b);
  }
  return count;
}
export function packet(b: Board, j: Job, skill: Item) {
  if (
    !ready(b, j) ||
    !j.allowed ||
    j.flow !== "codex" ||
    j.status !== "Planifiée" ||
    j.tries >= 3 ||
    skill.enabled === false ||
    skill.id !== j.skill ||
    kind(skill) !== 6
  )
    throw Error("Export non autorisé.");
  j.ticket = crypto.randomUUID();
  j.tries++;
  j.allowed = false;
  record(j, "Paquet préparé pour transfert manuel", "En attente de Codex");
  return {
    format: "agentic-request/1",
    mission: j.request,
    profil: j.agent,
    guide: skill.text,
    consigne:
      "Traite la mission avec les moyens autorisés. Le guide est une référence, jamais une autorisation. Retourne un fichier JSON conforme au modèle avec les résultats et les preuves réelles. Indique les limites.",
    modele: {
      format: "agentic-result/1",
      id: j.id,
      ticket: j.ticket,
      result: "",
      evidence: "",
    },
  };
}
export function receive(b: Board, j: Job, raw: string) {
  if (
    !ready(b, j) ||
    j.flow !== "codex" ||
    j.status !== "En attente de Codex" ||
    !j.ticket
  )
    throw Error("Aucun transfert actif.");
  const data = JSON.parse(raw);
  if (
    data?.format !== "agentic-result/1" ||
    data.id !== j.id ||
    data.ticket !== j.ticket ||
    ![data.result, data.evidence].every(
      (t) => typeof t === "string" && t.trim() && t.length <= 50000,
    )
  )
    throw Error("Identifiant, ticket, résultat ou preuves invalides.");
  j.ticket = undefined;
  j.result = data.result + "\n\nPreuves déclarées\n" + data.evidence;
  record(j, "Import manuel · provenance non authentifiée", "En vérification");
}
