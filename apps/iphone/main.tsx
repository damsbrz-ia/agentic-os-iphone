import { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";

type Item = {
  id: string;
  note: boolean;
  text: string;
  done: boolean;
  date: string;
};
const zone = "Europe/Paris";
const db = new Promise<IDBDatabase>((resolve, reject) => {
  const req = indexedDB.open("agentic-local", 1);
  req.onupgradeneeded = () =>
    req.result.createObjectStore("items", { keyPath: "id" });
  req.onsuccess = () => resolve(req.result);
  req.onerror = () => reject(req.error);
});
async function records(item?: Item, remove = false) {
  const database = await db;
  return new Promise<Item[]>((resolve, reject) => {
    const tx = database.transaction("items", item ? "readwrite" : "readonly");
    const store = tx.objectStore("items");
    if (item) remove ? store.delete(item.id) : store.put(item);
    const all = store.getAll();
    tx.oncomplete = () =>
      resolve(all.result.sort((a, b) => b.date.localeCompare(a.date)));
    tx.onabort = () => reject(tx.error);
  });
}
// Adaptation de Tasks/README.md et de render_task_body dans System/mcp/server.py
function download(i: Item) {
  const date = new Date(i.date).toLocaleDateString("sv-SE", { timeZone: zone });
  const content = i.note
    ? i.text
    : `---
title: ${JSON.stringify(i.text)}
category: personal
priority: P2
status: ${i.done ? "d" : "n"}
created_date: ${date}
---

# ${i.text}

## Context

## Next Actions
- [${i.done ? "x" : " "}] ${i.text}

## Progress Log
- ${date}: Création sur iPhone.
`;
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([content], { type: "text/markdown" }),
  );
  link.download = (i.note ? "note-" : "task-") + i.id + ".md";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
function App() {
  const [items, set] = useState<Item[]>([]),
    [tab, show] = useState(0),
    [edit, open] = useState<Item>(),
    [error, warn] = useState(""),
    [offline, ready] = useState(false);
  async function save(item?: Item, remove = false) {
    try {
      set(await records(item, remove));
      warn("");
      if (item) open(undefined);
    } catch {
      warn("Stockage indisponible. Vérifie l’espace libre avant de réessayer.");
    }
  }
  useEffect(() => {
    save();
    if ("serviceWorker" in navigator)
      navigator.serviceWorker
        .register("/sw.js")
        .then(() => navigator.serviceWorker.ready)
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
  }, []);
  const tasks = items.filter((i) => !i.note),
    done = tasks.filter((i) => i.done).length;
  const list = tab === 2 ? items.filter((i) => i.note) : tasks;
  const add = (note: boolean) =>
    open({
      id: crypto.randomUUID(),
      date: new Date().toISOString(),
      text: "",
      done: false,
      note,
    });
  return (
    <>
      <header>
        ///　Agentic OS{" "}
        <small>{offline ? "Hors ligne disponible" : "Sur cet appareil"}</small>
      </header>
      <p>
        {new Date().toLocaleDateString("fr-FR", {
          weekday: "long",
          day: "numeric",
          month: "long",
          timeZone: zone,
        })}
      </p>
      <h1>{["Aujourd’hui", "Mes tâches", "Mes notes"][tab]}</h1>
      {!tab && (
        <section>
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
      <div className="actions">
        {tab !== 2 && <button onClick={() => add(false)}>＋ Tâche</button>}
        {tab !== 1 && <button onClick={() => add(true)}>＋ Note</button>}
      </div>
      {!tab && <h3>Tâches en cours</h3>}
      {error && !edit && <strong role="alert">{error}</strong>}
      {(!tab ? tasks.length === done : !list.length) && (
        <article>
          {tab === 2
            ? "Ajoute ta première note."
            : tasks.length
              ? "Tout est terminé."
              : "Ajoute ta première tâche."}
        </article>
      )}
      {list
        .filter((i) => tab || !i.done)
        .map((i) => (
          <Row key={i.id} item={i} />
        ))}
      {!tab && (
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
      <nav>
        {["Accueil", "Tâches", "Notes"].map((t, k) => (
          <button
            key={t}
            aria-pressed={tab === k}
            onClick={() => {
              show(k);
              window.scrollTo(0, 0);
            }}
          >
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
              save({ ...edit, text: edit.text.trim() });
            }}
          >
            <h2>{edit.note ? "Note" : "Tâche"}</h2>
            <textarea
              autoFocus
              aria-label="Contenu"
              rows={edit.note ? 7 : 3}
              value={edit.text}
              onChange={(e) =>
                open({
                  ...edit,
                  text: edit.note
                    ? e.target.value
                    : e.target.value.replace(/\s*\n/g, " "),
                })
              }
            />
            {error && <strong role="alert">{error}</strong>}
            <div className="actions">
              <button disabled={!edit.text.trim()}>Enregistrer</button>
              <button type="button" onClick={() => open(undefined)}>
                Annuler
              </button>
            </div>
            {items.some((i) => i.id === edit.id) && (
              <div className="actions">
                <button type="button" onClick={() => download(edit)}>
                  Exporter .md
                </button>
                <button
                  type="button"
                  onClick={() =>
                    confirm("Supprimer définitivement ?") && save(edit, true)
                  }
                >
                  Supprimer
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
        {!i.note && (
          <input
            type="checkbox"
            aria-label="Terminée"
            checked={i.done}
            onChange={() => save({ ...i, done: !i.done })}
          />
        )}
        <button className="entry" onClick={() => open(i)}>
          {i.text}
        </button>
        ›
      </article>
    );
  }
}
createRoot(document.querySelector("main")!).render(<App />);
