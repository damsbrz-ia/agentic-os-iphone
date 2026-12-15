import { AssistantCore, activity } from "./Cockpit";
import { useEffect, useState } from "react";
import { fold, kind, title, type Item } from "./core";
import {
  agents,
  teams,
  manager,
  flows,
  record,
  plan,
  ready,
  finished,
  permission,
  runQueue,
  packet,
  receive,
  type Flow,
  type Board,
  type Job,
} from "./orchestration";
import { transaction } from "./missionStore";

function sendFile(data: unknown, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
  );
  a.download = name + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
export function Assistant({ items }: { items: Item[] }) {
  const [phase, signal] = useState("");
  const [line, type] = useState("");
  const [board, set] = useState<Board>(),
    [message, say] = useState(""),
    [flow, choose] = useState<Flow>("briefing"),
    [request, write] = useState(""),
    [deps, link] = useState<string[]>([]),
    [agent, assign] = useState("Codex"),
    [skill, pick] = useState(""),
    [busy, lock] = useState(false);
  useEffect(() => {
    transaction()
      .then(set)
      .catch((e) => {
        signal("Erreur");
        say(e.message);
      });
  }, []);
  function prepare() {
    const [word, ...args] = line.trim().split(/\s+/);
    const mapping = new Map<string, Flow>([
      ["briefing", "briefing"],
      ["echeances", "deadlines"],
      ["doublons", "duplicates"],
      ["catalogue", "audit"],
      ["notes", "search"],
      ["codex", "codex"],
    ]);
    const next = mapping.get(fold(word));
    if (!next || (!["search", "codex"].includes(next) && args.length)) {
      say(
        "Commande non reconnue. Utilise les exemples ou prépare une mission Codex.",
      );
      return;
    }
    choose(next);
    write(args.join(" "));
    say("Commande préparée. Vérifie le plan avant de continuer.");
    type("");
  }
  const guides = items.filter((i) => kind(i) === 6 && i.enabled !== false);
  const guide =
    guides.find((i) => i.id === skill) ||
    guides.find((i) => i.source?.includes("/writing-plans/")) ||
    guides[0];
  const manual = flow === "codex";
  const target = manual ? agent : flows[flow].agent;
  const jobs = board?.jobs || [];
  async function update(
    fn: (b: Board) => void,
    after?: () => void,
    operation = "Analyse",
  ) {
    if (busy || !board) return;
    lock(true);
    signal(operation);
    say("");
    try {
      const next = await transaction(board.revision, fn);
      set(next);
      signal(
        operation === "Exécution" && activity(next) === "Veille"
          ? "Réponse"
          : "",
      );
      after?.();
    } catch (e) {
      signal("Erreur");
      say((e as Error).message);
    } finally {
      lock(false);
    }
  }
  function mutate(
    j: Job,
    fn: (row: Job, b: Board) => void,
    after?: () => void,
  ) {
    return update(
      (b) =>
        fn(
          b.jobs.find((x) => x.id === j.id)!,
          b,
        ),
      after,
    );
  }
  function toggle(name: string) {
    return (
      <label key={name}>
        <input
          type="checkbox"
          checked={!board?.disabled.includes(name)}
          onChange={() =>
            update((b) => {
              if (b.disabled.includes(name))
                b.disabled = b.disabled.filter((n) => n !== name);
              else {
                b.disabled.push(name);
                for (const j of b.jobs)
                  if (
                    !finished(j) &&
                    [j.agent, manager(j.agent), "CEO Agent"].includes(name)
                  ) {
                    j.allowed = false;
                    if (j.ticket) {
                      j.ticket = undefined;
                      record(
                        j,
                        "Ticket invalidé après suspension",
                        j.tries >= 3 ? "Échouée" : "Bloquée",
                      );
                    }
                    record(j, "Profil désactivé · " + name);
                  }
              }
            })
          }
        />
        {name}
      </label>
    );
  }
  async function load(j: Job, file?: File) {
    if (!file) return;
    try {
      if (file.size > 500000) throw Error("Fichier trop volumineux.");
      const raw = await file.text();
      let issue = "";
      await mutate(
        j,
        (row, b) => {
          try {
            receive(b, row, raw);
          } catch (e) {
            issue =
              e instanceof SyntaxError
                ? "JSON invalide."
                : (e as Error).message;
            record(row, "Import refusé · " + issue);
          }
        },
        () => say(issue),
      );
    } catch (e) {
      signal("Erreur");
      say((e as Error).message);
    }
  }
  function transfer(j: Job) {
    const doc = guides.find((i) => i.id === j.skill);
    if (!doc) {
      say("Compétence indisponible. Crée une mission avec un autre guide.");
      return;
    }
    if (
      !confirm(
        "Exporter la consigne et le guide « " +
          title(doc) +
          " » ? Aucune autre donnée ne sera jointe.",
      )
    )
      return;
    let data: unknown;
    mutate(
      j,
      (row, b) => {
        data = packet(b, row, doc);
      },
      () => sendFile(data, "mission-" + j.id),
    );
  }
  return (
    <div className="assistant">
      <h1>Assistant</h1>
      <AssistantCore state={phase || activity(board)} />
      <p>Damien / CEO Agent</p>
      <small>
        Profils séquentiels sur cet appareil. Les rapports restent enregistrés
        même après suppression des sources. Les commandes locales utilisent des
        règles fixes. Codex nécessite un transfert manuel.
      </small>
      {message && <div role="status">{message}</div>}
      <fieldset disabled={!board || busy}>
        <div className="quick">
          <label>
            Commande rapide
            <input
              value={line}
              maxLength={8000}
              placeholder="notes planning"
              onChange={(e) => type(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") prepare();
              }}
            />
          </label>
          <button onClick={prepare}>Préparer</button>
        </div>
        <small>
          briefing · échéances · doublons · catalogue · notes + mot-clé · codex
          + demande
        </small>
        <details>
          <summary>Équipe et permissions</summary>
          <small>
            Décoche un profil pour suspendre son travail. Seules les commandes
            indiquées disposent d’un traitement local. Les autres profils sont
            disponibles comme consignes pour Codex.
          </small>
          {toggle("CEO Agent")}
          {Object.entries(teams).map(([m, list]) => (
            <details key={m}>
              <summary>Manager {m}</summary>
              {toggle(m)}
              {list.map((a) => (
                <div key={a}>
                  {toggle(a)}
                  <small>
                    {Object.values(flows)
                      .filter((f) => f.agent === a && f.scope)
                      .map((f) => f.label)
                      .join(", ") || "Codex manuel"}{" "}
                    ·{" "}
                    {
                      jobs.filter(
                        (j) => j.agent === a && j.status === "Terminée",
                      ).length
                    }{" "}
                    terminée(s)
                  </small>
                </div>
              ))}
            </details>
          ))}
        </details>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            update(
              (b) =>
                plan(
                  b,
                  flow,
                  request,
                  deps,
                  target,
                  manual ? guide?.id || "" : "",
                ),
              () => {
                write("");
                link([]);
              },
            );
          }}
        >
          <label>
            Workflow
            <select
              aria-label="Workflow"
              value={flow}
              onChange={(e) => {
                choose(e.target.value as Flow);
                write("");
              }}
            >
              {Object.entries(flows).map(([k, f]) => (
                <option key={k} value={k}>
                  {f.label}
                </option>
              ))}
            </select>
          </label>
          {(manual || flow === "search") && (
            <label>
              {manual ? "Consigne pour Codex" : "Texte recherché"}
              <textarea
                required
                maxLength={8000}
                value={request}
                onChange={(e) => write(e.target.value)}
              />
            </label>
          )}
          {manual && (
            <>
              <label>
                Spécialiste
                <select value={agent} onChange={(e) => assign(e.target.value)}>
                  {agents.map((a) => (
                    <option key={a}>{a}</option>
                  ))}
                </select>
              </label>
              <label>
                Compétence
                <select
                  value={guide?.id || ""}
                  onChange={(e) => pick(e.target.value)}
                >
                  {guides.map((i) => (
                    <option key={i.id} value={i.id}>
                      {title(i)}
                    </option>
                  ))}
                </select>
              </label>
              <details>
                <summary>Guide joint au fichier</summary>
                <pre>{guide?.text}</pre>
              </details>
            </>
          )}
          {!manual && (
            <details>
              <summary>Règle appliquée</summary>
              {
                {
                  briefing:
                    "Trois tâches ouvertes au maximum, par priorité puis échéance. Les blocages sont signalés séparément.",
                  deadlines:
                    "Tâches ouvertes triées par date, vingt premières échéances. Jour de référence à Paris.",
                  duplicates:
                    "Comparaison des idées après normalisation des accents, espaces et majuscules. Aucun effacement.",
                  audit:
                    "Contrôle de la présence des champs name et description. Le contenu des guides reste inerte.",
                  search:
                    "Recherche sans distinction de casse ni d’accents. Vingt extraits maximum.",
                }[flow]
              }
            </details>
          )}
          <small>
            Manager {manager(target)} → {target} · {flows[flow].access}
          </small>
          {jobs.some((j) => j.status !== "Annulée") && (
            <details open>
              <summary>Dépendances</summary>
              {jobs
                .filter((j) => j.status !== "Annulée")
                .map((j) => (
                  <label key={j.id}>
                    <input
                      type="checkbox"
                      aria-label={"Dépendances " + j.id}
                      checked={deps.includes(j.id)}
                      onChange={(e) =>
                        link(
                          e.target.checked
                            ? [...deps, j.id]
                            : deps.filter((id) => id !== j.id),
                        )
                      }
                    />
                    {j.request.slice(0, 55)} · {j.id.slice(0, 6)}
                  </label>
                ))}
            </details>
          )}
          <div className="actions">
            <button disabled={manual && !guide}>Planifier</button>
          </div>
        </form>
        <h3>File des missions · {jobs.length}</h3>
        <button
          className="run"
          disabled={
            !jobs.some((j) => j.status === "Planifiée" && j.flow !== "codex")
          }
          onClick={() => {
            let n = 0;
            update(
              (b) => {
                n = runQueue(b, items);
              },
              () => say(n + " mission(s) traitée(s)."),
              "Exécution",
            );
          }}
        >
          Exécuter la file
        </button>
        {jobs.map((j) => (
          <article className="mission" key={j.id}>
            <small>
              {j.id.slice(0, 6)} · Manager {manager(j.agent)} → {j.agent}
            </small>
            <h3>{flows[j.flow].label}</h3>
            {j.request !== flows[j.flow].label && <pre>{j.request}</pre>}
            <strong>{j.status}</strong>
            <div>{flows[j.flow].access}</div>
            {j.flow === "codex" && (
              <small>
                Guide ·{" "}
                {items.filter((i) => i.id === j.skill).map(title)[0] ||
                  "Indisponible"}
              </small>
            )}
            {j.deps.length > 0 && (
              <small>Après {j.deps.map((d) => d.slice(0, 6)).join(", ")}</small>
            )}
            {!ready(board!, j) && !finished(j) && (
              <div>Profil suspendu ou prérequis non terminé.</div>
            )}
            {j.result && <pre>{j.result}</pre>}
            {!finished(j) && (
              <>
                {ready(board!, j) &&
                  ["En attente d’autorisation", "Échouée"].includes(j.status) &&
                  j.tries < 3 && (
                    <button
                      onClick={() => mutate(j, (r) => permission(r, true))}
                    >
                      Autoriser
                    </button>
                  )}
                {j.allowed && (
                  <button
                    onClick={() => mutate(j, (r) => permission(r, false))}
                  >
                    Retirer l’autorisation
                  </button>
                )}
                {j.flow === "codex" && j.status === "Planifiée" && (
                  <button onClick={() => transfer(j)}>
                    Exporter pour Codex
                  </button>
                )}
                {j.status === "En attente de Codex" && j.tries < 3 && (
                  <button
                    onClick={() => mutate(j, (r) => permission(r, false))}
                  >
                    Invalider le ticket
                  </button>
                )}
                {j.status === "En attente de Codex" && (
                  <label>
                    Importer le résultat JSON
                    <input
                      type="file"
                      accept=".json"
                      onChange={(e) => {
                        load(j, e.target.files?.[0]);
                        e.target.value = "";
                      }}
                    />
                  </label>
                )}
                {j.status === "En vérification" && ready(board!, j) && (
                  <>
                    <div>
                      Vérifie les preuves. L’origine du fichier n’est pas
                      authentifiée.
                    </div>
                    <button
                      onClick={() =>
                        mutate(j, (r) =>
                          record(
                            r,
                            "Validation manuelle du propriétaire",
                            "Terminée",
                          ),
                        )
                      }
                    >
                      Valider les preuves
                    </button>
                    <button
                      onClick={() =>
                        mutate(j, (r) =>
                          record(r, "Résultat refusé", "Échouée"),
                        )
                      }
                    >
                      Refuser
                    </button>
                  </>
                )}
                <button
                  onClick={() =>
                    mutate(j, (r) => {
                      r.allowed = false;
                      r.ticket = undefined;
                      record(r, "Arrêt demandé", "Annulée");
                    })
                  }
                >
                  Annuler
                </button>
              </>
            )}
            <details>
              <summary>Journal · {j.tries}/3 tentatives</summary>
              <small>{j.id}</small>
              {j.log.map((l, i) => (
                <div key={i}>
                  {new Date(l.at).toLocaleString("fr-FR", {
                    timeZone: "Europe/Paris",
                  })}{" "}
                  · {l.event}
                </div>
              ))}
            </details>
          </article>
        ))}
        {jobs.length > 0 && (
          <div className="actions">
            <button
              onClick={() =>
                sendFile(
                  jobs.map(({ ticket, ...j }) => j),
                  "journal-missions",
                )
              }
            >
              Exporter le journal
            </button>
            <button
              onClick={() => {
                if (
                  confirm(
                    "Effacer les missions et les résultats de cet appareil ?",
                  )
                )
                  update(
                    (b) => {
                      b.jobs = [];
                    },
                    () => link([]),
                  );
              }}
            >
              Effacer les missions
            </button>
          </div>
        )}
      </fieldset>
    </div>
  );
}
