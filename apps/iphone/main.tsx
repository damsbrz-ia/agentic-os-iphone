const Backup = lazy(() => import("./Backup"));
const Integrations = lazy(() => import("./Integrations"));
import { lazy, Suspense } from "react";
const PersonalApps = lazy(() =>
  import("./Personal").then((m) => ({ default: m.PersonalApps })),
);
import { Hub, Clock, Icon, useBoard, useWidgets } from "./Cockpit";
import { Atlas, Guard } from "./Atlas";
import { blank } from "./orchestration";
import { Assistant } from "./Assistant";
import { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";
import "./personal.css";
import "./vision.css";

import {
  catalog,
  decode,
  download,
  fold,
  fresh,
  kind,
  labels,
  title,
  type Item,
} from "./core";
const zone = "Europe/Paris";
const db = new Promise<IDBDatabase>((resolve, reject) => {
  const req = indexedDB.open("agentic-local", 1);
  req.onupgradeneeded = () =>
    req.result.createObjectStore("items", { keyPath: "id" });
  req.onsuccess = () => resolve(req.result);
  req.onerror = () => reject(req.error);
});
async function records(item?: Item | Item[], remove = false, expected?: Item) {
  const database = await db;
  return new Promise<Item[]>((resolve, reject) => {
    const tx = database.transaction("items", item ? "readwrite" : "readonly");
    const store = tx.objectStore("items");
    if (Array.isArray(item)) item.forEach((i) => store.add(i));
    let all: IDBRequest<Item[]>;
    if (item && !Array.isArray(item)) {
      const read = store.get(item.id);
      read.onsuccess = () => {
        if (JSON.stringify(read.result) !== JSON.stringify(expected)) {
          reject(
            Error(
              "Conflit entre onglets. Copie tes modifications puis recharge la page.",
            ),
          );
          tx.abort();
          return;
        }
        remove ? store.delete(item.id) : store.put(item);
        all = store.getAll();
      };
    } else all = store.getAll();
    tx.oncomplete = () =>
      resolve(all.result.sort((a, b) => b.date.localeCompare(a.date)));
    tx.onabort = () => reject(tx.error);
  });
}
function App() {
  const [group, select] = useState(3),
    [query, search] = useState(""),
    [notice, report] = useState("");
  const [updateReady, notify] = useState(false);
  const [loaded, loadedSet] = useState(false);
  const [stored, set] = useState<Item[]>([]),
    [tab, show] = useState(
      location.hash === "#assistant"
        ? 4
        : location.hash === "#briefing"
          ? 15
          : 0,
    ),
    [edit, open] = useState<Item>(),
    [error, warn] = useState(""),
    [offline, ready] = useState(false);
  const { board, error: boardError } = useBoard(tab);
  const { show: visible, prefs } = useWidgets();
  function go(k: number) {
    if (k === 3) select(3);
    show(k);
    search("");
    report("");
    window.scrollTo(0, 0);
  }
  const items = stored.map((i) =>
    i.goalId
      ? {
          ...i,
          goal:
            stored.find((g) => g.id === i.goalId && kind(g) === 3)?.text ||
            i.goal,
        }
      : i,
  );
  async function save(item?: Item, remove = false) {
    try {
      const old = items.find((i) => i.id === item?.id);
      if (item && old && old.text !== item.text)
        item = {
          ...item,
          history: [old.text, ...(old.history || [])].slice(0, 10),
        };
      set(
        await records(
          item,
          remove,
          stored.find((i) => i.id === item?.id),
        ),
      );
      loadedSet(true);
      warn("");
      if (item) open(undefined);
    } catch (e) {
      warn(
        e instanceof Error && e.message.startsWith("Conflit")
          ? e.message
          : "Stockage indisponible. Vérifie l’espace libre avant de réessayer.",
      );
    }
  }
  useEffect(() => {
    save();
    const jump = () => {
      if (location.hash === "#assistant") go(4);
      if (location.hash === "#briefing") go(15);
    };
    window.addEventListener("hashchange", jump);
    if ("serviceWorker" in navigator)
      navigator.serviceWorker
        .register("/sw.js")
        .then((reg) => {
          function check() {
            if (reg.waiting && navigator.serviceWorker.controller) notify(true);
          }
          check();
          const track = () =>
            reg.installing?.addEventListener("statechange", check);
          track();
          reg.addEventListener("updatefound", track);
          return navigator.serviceWorker.ready;
        })
        .then(() => {
          if (navigator.serviceWorker.controller) ready(true);
          else
            navigator.serviceWorker.addEventListener(
              "controllerchange",
              () => ready(true),
              { once: true },
            );
        })
        .catch(() => ready(false));
    return () => window.removeEventListener("hashchange", jump);
  }, []);

  const space = tab === 3;
  const current = space ? group : tab;
  const all = [
    ...items,
    ...catalog.filter((c) => !items.some((i) => i.id === c.id)),
  ];
  const tasks = items
    .filter((i) => kind(i) === 1)
    .sort(
      (a, b) =>
        (a.priority || "P2").localeCompare(b.priority || "P2") ||
        (a.due || "z").localeCompare(b.due || "z"),
    );
  const done = tasks.filter((i) => i.done).length;
  const list = (space ? all : tab === 2 ? items : tasks).filter(
    (i) =>
      (!current || kind(i) === current) &&
      fold(
        [i.text, i.tags, i.body, i.goal, i.category, i.source, i.priority].join(
          " ",
        ),
      ).includes(fold(query)),
  );
  const add = (note: boolean) => open(fresh(note ? 2 : 1));
  async function restore(files: File[]) {
    try {
      if (
        files.length > 300 ||
        files.reduce((sum, f) => sum + f.size, 0) > 64000000
      )
        throw Error();
      const batch = (
        await Promise.all(
          files.map(async (f) =>
            (await decode(f, current || 2)).map((row) => ({
              row,
              backup: /\.json$/i.test(f.name),
            })),
          ),
        )
      ).flat();
      const accepted: Item[] = [];
      const ids = new Set(items.map((i) => i.id));
      const fingerprint = (i: Item) =>
        JSON.stringify([kind(i), i.meta, i.text, i.body]);
      const signatures = batch.some((entry) => !entry.backup)
        ? new Set(items.map(fingerprint))
        : undefined;
      for (const { row, backup } of batch) {
        if (ids.has(row.id)) continue;
        if (signatures) {
          const signature = fingerprint(row);
          if (!backup && signatures.has(signature)) continue;
          signatures.add(signature);
        }
        ids.add(row.id);
        accepted.push(row);
      }
      if (!accepted.length) {
        report("Aucun nouvel élément.");
        return;
      }
      if (
        !confirm(
          "Importer " +
            accepted.length +
            " élément(s) sur cet appareil ? Les données existantes seront conservées.",
        )
      )
        return;
      set(await records(accepted));
      report(
        accepted.length +
          " importé(s) · " +
          (batch.length - accepted.length) +
          " doublon(s) ignoré(s)",
      );
      search("");
    } catch {
      report("Import refusé. Vérifie le format et la taille des fichiers.");
    }
  }
  return (
    <>
      <header>
        <span className="brand">
          <i />
          Agentic OS
        </span>
        <Clock />
        <small>{offline ? "Hors ligne disponible" : "Sur cet appareil"}</small>
      </header>
      {updateReady && (
        <article role="status">
          Mise à jour prête. Enregistre ton travail, ferme tous les onglets et
          fenêtres de l’app puis rouvre-la.
        </article>
      )}
      {tab >= 7 ? (
        <Guard
          fallback={
            <article>
              Application indisponible. Reviens à l’accueil et recharge.
            </article>
          }
        >
          <Suspense fallback={<p>Ouverture…</p>}>
            {tab === 15 ? (
              <Integrations items={items} go={go} edit={open} />
            ) : (
              <PersonalApps items={items} edit={open} first={tab - 7} />
            )}
          </Suspense>
        </Guard>
      ) : tab >= 5 ? (
        <Guard
          key={tab}
          fallback={
            <article>
              Carte indisponible. Les fiches et journaux restent accessibles
              dans Espace et Assistant.
            </article>
          }
        >
          {boardError && <div role="alert">Journaux indisponibles</div>}
          <Atlas
            brain={tab === 6}
            items={all}
            board={board || blank()}
            edit={open}
            go={go}
          />
        </Guard>
      ) : tab === 4 ? (
        <Assistant items={all} />
      ) : (
        <>
          <p>
            {new Date().toLocaleDateString("fr-FR", {
              weekday: "long",
              day: "numeric",
              month: "long",
              timeZone: zone,
            })}
          </p>
          <h1>
            {["Aujourd’hui", "Mes tâches", "Mes notes", "Mon espace"][tab]}
          </h1>
          {!tab && (
            <>
              <button className="launcher" onClick={() => go(7)}>
                Applications<span>Planning · Agenda · Documents ↗</span>
              </button>
              <button className="connections" onClick={() => go(15)}>
                Intégrations<span>MCP · Raccourcis · OpenAI ↗</span>
              </button>
              <Hub
                items={all}
                go={go}
                board={loaded ? board : undefined}
                error={boardError || !!error}
                visible={visible}
                offline={offline}
              />
              {prefs}
              <details className="personal availability">
                <summary>Disponibilité et confidentialité</summary>
                <p>
                  Les tâches, notes, missions et documents restent dans ce
                  navigateur. Les alertes du tableau de bord sont locales.
                  Notifications push, verrouillage de l’app et synchronisation
                  automatique indisponibles.
                </p>
                <p>
                  Les agents sont des profils. Seules les règles de l’Assistant
                  s’exécutent localement. Les autres traitements exigent une
                  action manuelle ou une intégration autorisée.
                </p>
                <button onClick={() => go(3)}>Sauvegarder mes données</button>
              </details>
            </>
          )}
          {space && (
            <div className="groups">
              {labels.map((name, k) => (
                <button
                  key={k}
                  aria-pressed={group === k}
                  onClick={() => {
                    select(k);
                    search("");
                    report("");
                  }}
                >
                  {k ? name : "Tout"}
                </button>
              ))}
            </div>
          )}
          {tab !== 0 && (
            <>
              <input
                className="search"
                type="search"
                aria-label="Rechercher"
                placeholder="Rechercher"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
              {space && (
                <>
                  <Suspense fallback={<p>Ouverture…</p>}>
                    <Backup />
                  </Suspense>
                  <small>
                    Le fichier JSON contient seulement les fiches et les guides
                    personnalisés, en clair.
                  </small>
                  <h3>
                    {labels[current] && current
                      ? labels[current]
                      : "Tous les éléments"}{" "}
                    · {list.length}
                  </h3>
                  <small>
                    Les guides sont consultables et modifiables localement.
                    Aucune instruction ne s’exécute.
                  </small>
                  <div className="actions">
                    {current > 0 && (
                      <button
                        onClick={() =>
                          open(
                            fresh(
                              current,
                              current === 6
                                ? "---\nname: nouvelle-competence\ndescription: À compléter\n---\n"
                                : "",
                            ),
                          )
                        }
                      >
                        ＋ Créer
                      </button>
                    )}
                    <button onClick={() => download(undefined, items)}>
                      Sauvegarde JSON
                    </button>
                  </div>
                </>
              )}
              {(!space || current > 0) && (
                <label className="upload">
                  Importer dans {labels[current]} ou restaurer une sauvegarde
                  <input
                    type="file"
                    multiple
                    accept=".md,.json,.txt"
                    onChange={(e) => {
                      restore(Array.from(e.target.files || []));
                      e.target.value = "";
                    }}
                  />
                </label>
              )}
              {notice && <div role="status">{notice}</div>}
            </>
          )}
          {!tab && visible(1) && (
            <section className="progress">
              <div>
                <span>Progression des tâches</span>
                <h2>{tasks.length - done} à faire</h2>
              </div>
              <b
                style={{
                  background:
                    "conic-gradient(#f3cf9d " +
                    (100 * done) / (tasks.length || 1) +
                    "%,#ffffff26 0)",
                }}
              >
                <em>
                  {done}/{tasks.length}
                </em>
              </b>
            </section>
          )}
          {!space && (
            <div className="actions">
              {tab !== 2 && (
                <button onClick={() => add(false)}>＋ Tâche</button>
              )}
              {tab !== 1 && <button onClick={() => add(true)}>＋ Note</button>}
            </div>
          )}
          {!tab && visible(2) && <h3>Tâches en cours</h3>}
          {error && !edit && <strong role="alert">{error}</strong>}
          {(tab !== 0 || visible(2)) &&
            (!tab ? tasks.length === done : !list.length) && (
              <article>
                {tab && (space || query)
                  ? "Aucun résultat."
                  : tab === 2
                    ? "Ajoute ta première note."
                    : tasks.length
                      ? "Tout est terminé."
                      : "Ajoute ta première tâche."}
              </article>
            )}
          {list
            .filter((i) => tab || (visible(2) && !i.done))
            .map((i) => (
              <Row key={i.id} item={i} />
            ))}
          {!tab && visible(3) && (
            <>
              <h3>Notes récentes</h3>
              {items
                .filter((i) => i.note)
                .slice(0, 3)
                .map((i) => (
                  <Row key={i.id} item={i} />
                ))}
              {items.length === tasks.length && (
                <article>Aucune note pour le moment.</article>
              )}
            </>
          )}
        </>
      )}
      <nav>
        {["Accueil", "Tâches", "Notes", "Espace", "Assistant"].map((t, k) => (
          <button
            key={t}
            aria-pressed={tab === k || (k === 3 && tab >= 5)}
            onClick={() => {
              show(k);
              search("");
              report("");
              window.scrollTo(0, 0);
            }}
          >
            <Icon n={k} />
            {t}
          </button>
        ))}
      </nav>
      {edit && (
        <dialog
          ref={(d) => {
            if (d && !d.open) d.showModal();
          }}
          onCancel={() => open(undefined)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              save({
                ...edit,
                text: kind(edit) === 1 ? edit.text.trim() : edit.text,
              });
            }}
          >
            <h2>
              {kind(edit) === 1
                ? "Tâche"
                : kind(edit) === 2
                  ? "Note"
                  : labels[kind(edit)]}
            </h2>
            <textarea
              autoFocus
              aria-label="Contenu"
              rows={kind(edit) !== 1 ? 9 : 3}
              value={edit.text}
              onChange={(e) =>
                open({
                  ...edit,
                  text:
                    kind(edit) !== 1
                      ? e.target.value
                      : e.target.value.replace(/\s*\n/g, " "),
                })
              }
            />
            <label>
              Étiquettes
              <input
                value={edit.tags || ""}
                onChange={(e) => open({ ...edit, tags: e.target.value })}
              />
            </label>
            {kind(edit) === 4 && (
              <button
                type="button"
                onClick={() =>
                  open({
                    ...edit,
                    kind: 1,
                    body: edit.text,
                    text: edit.text.split("\n")[0],
                  })
                }
              >
                Transformer en tâche
              </button>
            )}
            {kind(edit) === 6 && (
              <label>
                <input
                  type="checkbox"
                  checked={edit.enabled !== false}
                  onChange={(e) => open({ ...edit, enabled: e.target.checked })}
                />{" "}
                Disponible pour l’export manuel Codex
              </label>
            )}
            {kind(edit) === 1 && (
              <>
                <label>
                  Priorité
                  <select
                    value={edit.priority || "P2"}
                    onChange={(e) =>
                      open({ ...edit, priority: e.target.value })
                    }
                  >
                    {["P0", "P1", "P2", "P3"].map((p) => (
                      <option key={p}>{p}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Catégorie
                  <input
                    value={edit.category || ""}
                    placeholder="personal"
                    onChange={(e) =>
                      open({ ...edit, category: e.target.value })
                    }
                  />
                </label>
                <label>
                  Échéance
                  <input
                    type="date"
                    value={edit.due || ""}
                    onChange={(e) => open({ ...edit, due: e.target.value })}
                  />
                </label>
                <label>
                  Objectif
                  <select
                    aria-label="Objectif"
                    value={edit.goalId || edit.goal || ""}
                    onChange={(e) =>
                      open({
                        ...edit,
                        goalId: e.target.value,
                        goal:
                          items.find((i) => i.id === e.target.value)?.text ||
                          "",
                      })
                    }
                  >
                    <option value="">Sans objectif</option>
                    {items
                      .filter((i) => kind(i) === 3)
                      .map((i) => (
                        <option key={i.id} value={i.id}>
                          {i.text}
                        </option>
                      ))}
                    {edit.goal && !items.some((i) => i.id === edit.goalId) && (
                      <option value={edit.goalId || edit.goal}>
                        {edit.goal}
                      </option>
                    )}
                  </select>
                </label>
                <label>
                  État
                  <select
                    value={edit.done ? "d" : edit.status || "n"}
                    onChange={(e) =>
                      open({
                        ...edit,
                        done: e.target.value === "d",
                        status: e.target.value === "d" ? "n" : e.target.value,
                      })
                    }
                  >
                    <option value="n">À faire</option>
                    <option value="s">En cours</option>
                    <option value="b">Bloquée</option>
                    <option value="d">Vérifiée et terminée</option>
                  </select>
                </label>
                <label>
                  Contexte, étapes et résultat
                  <textarea
                    rows={4}
                    value={edit.body || ""}
                    onChange={(e) => open({ ...edit, body: e.target.value })}
                  />
                </label>
              </>
            )}
            {edit.history?.map((t, n) => (
              <details key={n}>
                <summary>Version précédente {n + 1}</summary>
                <pre>{t}</pre>
              </details>
            ))}
            {error && <strong role="alert">{error}</strong>}
            <div className="actions">
              <button disabled={!edit.text.trim()}>Enregistrer</button>
              <button type="button" onClick={() => open(undefined)}>
                Annuler
              </button>
            </div>
            {all.some((i) => i.id === edit.id) && (
              <div className="actions">
                <button type="button" onClick={() => download(edit)}>
                  {edit.source?.endsWith(".json")
                    ? "Exporter .json"
                    : "Exporter .md"}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    confirm("Supprimer définitivement ?") && save(edit, true)
                  }
                  disabled={
                    !!edit.source && !items.some((i) => i.id === edit.id)
                  }
                >
                  {edit.source ? "Réinitialiser" : "Supprimer"}
                </button>
              </div>
            )}
          </form>
        </dialog>
      )}
    </>
  );
  function Row({ item: i }: { item: Item }) {
    return (
      <article>
        {kind(i) === 1 && (
          <input
            type="checkbox"
            aria-label="Terminée"
            checked={i.done}
            onChange={() => save({ ...i, done: !i.done })}
          />
        )}
        <button className="entry" onClick={() => open(i)}>
          <span>{title(i)}</span>
          {kind(i) === 1 && (
            <small>
              {[
                i.priority || "P2",
                i.due,
                i.goal,
                i.status === "b" && !i.done ? "Bloquée" : "",
              ]
                .filter(Boolean)
                .join(" · ")}
            </small>
          )}
          {space && (
            <small>
              {labels[kind(i)]} {i.tags}
            </small>
          )}
        </button>
        ›
      </article>
    );
  }
}
createRoot(document.querySelector("main")!).render(<App />);
