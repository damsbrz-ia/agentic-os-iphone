import { useEffect, useState } from "react";
import { fold, fresh, kind, labels, markdown, title, type Item } from "./core";
import { Planner, Calendar, type Props } from "./Planner";
import { archive, bytesOf, extract, fileOut, vault } from "./extraction";
import { localData, type Personal, type Entry } from "./privateStore";
import "./personal.css";
type More = Props & { items: Item[]; edit: (i: Item) => void };
const ident = () => crypto.randomUUID();
const apps = [
  "Planning McDonald’s",
  "Calendrier",
  "Documents",
  "Projets",
  "Objectifs",
  "Communication",
  "Recherche",
  "Obsidian",
];
const includes = (q: string, t: string) => fold(t).includes(fold(q.trim()));
function Documents({ data, save, edit }: More) {
  const [group, tag] = useState("Général"),
    [query, search] = useState(""),
    [msg, say] = useState(""),
    [busy, lock] = useState(false),
    [other, compare] = useState(""),
    [force, setForce] = useState(false);
  const second = data.docs.find((d) => d.id === other);
  async function read(file?: File) {
    if (!file) return;
    say("Lecture…");
    lock(true);
    try {
      const text = await extract(file, say, force);
      if (text.length > 1000000) throw Error("Texte trop volumineux.");
      const entry = { id: ident(), file, name: file.name, text, group };
      const ok = await save({ docs: [entry, ...data.docs] });
      say(
        ok
          ? "Document conservé uniquement sur cet appareil."
          : "Document non enregistré.",
      );
    } catch (e) {
      say((e as Error).message);
    } finally {
      lock(false);
    }
  }
  return (
    <>
      <label>
        Dossier
        <input value={group} onChange={(e) => tag(e.target.value)} />
      </label>
      <label>
        <input
          type="checkbox"
          checked={force}
          onChange={(e) => setForce(e.target.checked)}
        />{" "}
        Forcer l’OCR PDF
      </label>
      <label>
        Ajouter un document
        <input
          disabled={busy}
          type="file"
          accept=".txt,.md,.csv,.pdf,.docx,.xlsx,.json,.zip,image/*"
          onChange={(e) => {
            read(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </label>
      <small>
        16 Mo maximum. Les ZIP affichent les noms compatibles. Aucun résumé IA
        sans moteur connecté.
      </small>
      <div role="status">{msg}</div>
      <input
        aria-label="Rechercher un document"
        type="search"
        placeholder="Nom, dossier, contenu"
        value={query}
        onChange={(e) => search(e.target.value)}
      />
      <label>
        Comparer avec
        <select value={other} onChange={(e) => compare(e.target.value)}>
          <option value="">Aucun</option>
          {data.docs.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
      </label>
      {data.docs
        .filter((d) => includes(query, d.name + " " + d.group + " " + d.text))
        .map((d) => (
          <details key={d.id}>
            <summary>
              {d.name} · {d.group}
            </summary>
            <pre>{d.text.slice(0, 12000) || "Aucun texte extrait."}</pre>
            {second && second !== d && (
              <pre>{difference(second.text, d.text)}</pre>
            )}
            <button
              disabled={!d.text.trim()}
              onClick={() => edit({ ...fresh(2, d.text), tags: d.group })}
            >
              Ajouter au cerveau
            </button>
            <button
              onClick={() =>
                edit({
                  ...fresh(1, "Vérifier " + d.name),
                  body: d.text.slice(0, 2000),
                })
              }
            >
              Créer une tâche
            </button>
            <button onClick={() => fileOut(d.name + ".txt", d.text)}>
              Exporter le texte
            </button>
            {d.file && (
              <button onClick={() => fileOut(d.name, d.file!, d.file!.type)}>
                Original
              </button>
            )}
            <button
              onClick={() =>
                save({
                  docs: data.docs.map((v) => (v === d ? { ...d, group } : v)),
                })
              }
            >
              Déplacer vers {group}
            </button>
            <button
              onClick={() =>
                confirm("Supprimer ce document local ?") &&
                save({ docs: data.docs.filter((v) => v !== d) })
              }
            >
              Supprimer
            </button>
          </details>
        ))}
    </>
  );
}
function difference(before: string, after: string) {
  const a = new Set(before.split("\n")),
    b = new Set(after.split("\n"));
  const lines = [
    ...[...a].filter((l) => !b.has(l)).map((l) => "− " + l),
    ...[...b].filter((l) => !a.has(l)).map((l) => "+ " + l),
  ];
  return lines.length
    ? lines.slice(0, 100).join("\n")
    : "Mêmes lignes hors ordre et répétitions.";
}
function Projects({ items, data, save, edit }: More) {
  const [project, set] = useState<Entry>({
    name: "",
    text: "",
    id: "",
    group: "",
  });
  const goals = items.filter((i) => kind(i) === 3);
  return (
    <>
      <label>
        Nom du projet
        <input
          value={project.name}
          onChange={(e) => set({ ...project, name: e.target.value })}
        />
      </label>
      <label>
        Description
        <textarea
          value={project.text}
          onChange={(e) => set({ ...project, text: e.target.value })}
        />
      </label>
      <label>
        Objectif associé
        <select
          value={project.goal || ""}
          onChange={(e) => set({ ...project, goal: e.target.value })}
        >
          <option value="">Sans objectif</option>
          {goals.map((i) => (
            <option value={i.id} key={i.id}>
              {i.text}
            </option>
          ))}
        </select>
      </label>
      <button
        disabled={!project.name.trim()}
        onClick={async () => {
          if (
            await save({
              projects: [
                { ...project, id: project.id || ident() },
                ...data.projects.filter((p) => p.id !== project.id),
              ],
            })
          )
            set({ id: "", name: "", group: "", text: "" });
        }}
      >
        Enregistrer le projet
      </button>
      {data.projects.map((p) => {
        const tasks = items.filter(
          (i) =>
            kind(i) === 1 &&
            i.tags
              ?.split(",")
              .map((t) => t.trim())
              .includes("projet-" + p.id),
        );
        const goal = goals.find((i) => i.id === p.goal);
        return (
          <article key={p.id}>
            <strong>{p.name}</strong>
            <pre>{p.text}</pre>
            <div>
              {goal?.text} · {tasks.filter((i) => i.done).length}/{tasks.length}{" "}
              tâches terminées
            </div>
            {tasks.map((i) => (
              <button key={i.id} onClick={() => edit(i)}>
                {i.text}
              </button>
            ))}
            <button
              onClick={() =>
                edit({
                  ...fresh(1),
                  tags: "projet-" + p.id,
                  goalId: goal?.id,
                  goal: goal?.text,
                })
              }
            >
              Nouvelle tâche
            </button>
            <button onClick={() => set(p)}>Modifier</button>
            <button
              onClick={() =>
                confirm("Supprimer le projet et conserver ses tâches ?") &&
                save({ projects: data.projects.filter((v) => v !== p) })
              }
            >
              Supprimer
            </button>
          </article>
        );
      })}
    </>
  );
}
function Communication({ data, save }: Props) {
  const [contact, set] = useState<Entry>({
      name: "",
      text: "",
      group: "",
      id: "",
    }),
    [body, write] = useState(""),
    [msg, say] = useState("");
  const phone = contact.group.replace(/[ ().-]/g, "");
  function launch(channel: string) {
    const email = channel === "Mail";
    if (
      email
        ? !/^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(contact.text)
        : !/^\+?\d{7,15}$/.test(phone)
    ) {
      say("Vérifie les coordonnées.");
      return;
    }
    if (channel === "WhatsApp" && !phone.startsWith("+")) {
      say("Utilise le format international avec +.");
      return;
    }
    const recipient = email ? contact.text : phone;
    if (
      !confirm(
        "Ouvrir " +
          channel +
          " pour " +
          recipient +
          " ? " +
          (channel === "WhatsApp"
            ? "Le numéro et le brouillon seront transmis à WhatsApp."
            : "") +
          (channel === "SMS"
            ? "Copie le texte avant de le coller dans Messages."
            : ""),
      )
    )
      return;
    const encoded = encodeURIComponent(body);
    location.href = email
      ? "mailto:" +
        encodeURIComponent(recipient).replace("%40", "@") +
        "?body=" +
        encoded
      : channel === "Appel"
        ? "tel:" + phone
        : channel === "SMS"
          ? "sms:" + phone
          : "https://wa.me/" + phone.slice(1) + "?text=" + encoded;
  }
  return (
    <>
      <small>
        Aucun compte connecté. Vérifie le destinataire et confirme l’envoi dans
        l’application choisie.
      </small>
      {data.contacts.map((c) => (
        <button key={c.id} onClick={() => set(c)}>
          {c.name}
        </button>
      ))}
      <label>
        Contact
        <input
          value={contact.name}
          onChange={(e) => set({ ...contact, name: e.target.value })}
        />
      </label>
      <label>
        Téléphone
        <input
          type="tel"
          value={contact.group}
          onChange={(e) => set({ ...contact, group: e.target.value })}
        />
      </label>
      <label>
        Adresse mail
        <input
          type="email"
          value={contact.text}
          onChange={(e) => set({ ...contact, text: e.target.value })}
        />
      </label>
      <button
        disabled={!contact.name.trim()}
        onClick={() =>
          save({
            contacts: [
              { ...contact, id: contact.id || ident() },
              ...data.contacts.filter((c) => c.id !== contact.id),
            ],
          })
        }
      >
        Enregistrer le contact
      </button>
      <button onClick={() => set({ name: "", text: "", group: "", id: "" })}>
        Nouveau
      </button>
      {contact.id && (
        <button
          onClick={() =>
            confirm("Retirer ce contact local ?") &&
            save({ contacts: data.contacts.filter((c) => c.id !== contact.id) })
          }
        >
          Supprimer
        </button>
      )}
      <label>
        Brouillon
        <textarea
          rows={5}
          value={body}
          onChange={(e) => write(e.target.value)}
        />
      </label>
      <button
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(body);
            say("Brouillon copié.");
          } catch {
            say("Sélectionne le texte pour le copier.");
          }
        }}
      >
        Copier
      </button>
      {["Mail", "SMS", "Appel", "WhatsApp"].map((c) => (
        <button key={c} onClick={() => launch(c)}>
          {c}
        </button>
      ))}
      <div role="status">{msg}</div>
      <small>
        Notifications de missions dans Accueil. Pas de lecture des
        conversations, de Gmail ni d’envoi automatique.
      </small>
    </>
  );
}
function Vault({ data, save, items, edit }: More) {
  const [msg, say] = useState("");
  async function load(file?: File) {
    if (!file) return;
    try {
      if (file.size > 16000000) throw Error("Archive trop volumineuse.");
      const entries = archive(new Uint8Array(await file.arrayBuffer()));
      const docs = [...data.docs];
      let count = 0;
      let conflicts = 0;
      for (const [path, bytes] of Object.entries(entries)) {
        let name = path;
        if (!/\.(md|jpe?g|png|pdf|webp)$/i.test(name)) continue;
        const previous = docs.find(
          (d) => d.group === "Obsidian" && d.name === name,
        );
        if (previous) {
          const old =
            previous.file && new Uint8Array(await previous.file.arrayBuffer());
          if (
            old &&
            old.length === bytes.length &&
            bytes.every((b, i) => b === old[i])
          )
            continue;
          conflicts++;
          let index = 1;
          do {
            name = path.replace(/(\.[^.]+)$/, " (conflit " + index++ + ")$1");
          } while (
            Object.hasOwn(entries, name) ||
            docs.some((d) => d.group === "Obsidian" && d.name === name)
          );
        }
        const text = /\.md$/i.test(name) ? new TextDecoder().decode(bytes) : "";
        docs.push({
          id: ident(),
          group: "Obsidian",
          text,
          name,
          file: new File([new Uint8Array(bytes)], name.split("/").pop()!),
        });
        count++;
      }
      if (!count) return say("Aucun nouveau fichier compatible.");
      if (
        !confirm(
          "Importer " +
            count +
            " fichier(s) dont " +
            conflicts +
            " conflit(s) conservés sous un autre nom ?",
        )
      )
        return say("Import annulé.");
      if (await save({ docs }))
        say(count + " fichier(s) importé(s) · " + conflicts + " conflit(s).");
    } catch (e) {
      say((e as Error).message);
    }
  }
  async function exportZip() {
    try {
      const files = items
        .filter((i) => kind(i) === 2)
        .map((i) => ({
          name: "Agentic/" + encodeURIComponent(i.id) + ".md",
          data: bytesOf(
            i.tags
              ? "---\ntags: " +
                  JSON.stringify(i.tags.split(",").map((t) => t.trim())) +
                  "\n---\n" +
                  markdown(i)
              : markdown(i),
          ),
        }));
      for (const d of data.docs.filter(
        (d) => d.group === "Obsidian" && d.file,
      )) {
        const content = new Uint8Array(await d.file!.arrayBuffer());
        const current = files.find((f) => f.name === d.name);
        if (current) {
          if (
            current.data.length === content.length &&
            content.every((b, i) => b === current.data[i])
          )
            continue;
          current.name = "Agentic/" + crypto.randomUUID() + ".md";
        }
        files.push({ name: d.name, data: content });
      }
      if (!files.length) throw Error("Aucune note à exporter.");
      fileOut("coffre.zip", vault(files), "application/zip");
    } catch (e) {
      say((e as Error).message);
    }
  }
  return (
    <>
      <small>
        Import ZIP local. Les dossiers, pièces jointes compatibles et fichiers
        Markdown sont conservés dans Documents. Aucun dossier iCloud
        synchronisé.
      </small>
      <label>
        Importer un coffre
        <input
          type="file"
          accept=".zip"
          onChange={(e) => {
            load(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </label>
      <button onClick={exportZip}>Exporter le coffre et les notes</button>
      <div role="status">{msg}</div>
      {data.docs
        .filter((d) => d.group === "Obsidian" && d.text)
        .map((d) => (
          <button key={d.id} onClick={() => edit(fresh(2, d.text))}>
            Créer une note · {d.name}
          </button>
        ))}
    </>
  );
}
function Search({ data, items, edit }: More) {
  const [q, set] = useState("");
  const hits = [
    ...items.map((i) => ({
      label: labels[kind(i)],
      name: title(i),
      text: [i.text, i.tags, i.body].join(" "),
      item: i,
    })),
    ...[data.docs, data.projects, data.contacts].flatMap((list, k) =>
      list.map((d) => ({
        label: ["Document", "Projet", "Contact"][k],
        name: d.name,
        text: d.group + " " + d.text,
        item: undefined,
      })),
    ),
    ...[...data.events, ...(data.versions[0]?.rows || [])].map((r) => ({
      label: "Calendrier",
      name: r.label || "McDo",
      text: r.day + " " + r.time,
      item: undefined,
    })),
  ].filter(
    (r) => q.trim() && includes(q, r.label + " " + r.name + " " + r.text),
  );
  return (
    <>
      <input
        type="search"
        aria-label="Recherche globale"
        value={q}
        placeholder="Rechercher sur cet appareil"
        onChange={(e) => set(e.target.value)}
      />
      <small>{hits.length} résultat(s) · 100 premiers affichés</small>
      {hits.slice(0, 100).map((r, k) => (
        <details key={k}>
          <summary>
            {r.label} · {r.name}
          </summary>
          <pre>{r.text.slice(0, 2500)}</pre>
          {r.item && <button onClick={() => edit(r.item!)}>Ouvrir</button>}
        </details>
      ))}
    </>
  );
}
export function PersonalApps({
  items,
  edit,
  first,
}: {
  items: Item[];
  edit: (i: Item) => void;
  first: number;
}) {
  const [data, set] = useState<Personal>(),
    [tab, show] = useState(first),
    [msg, say] = useState("");
  useEffect(() => {
    localData()
      .then(set)
      .catch((e) => say(e.message));
  }, []);
  async function save(patch: Partial<Personal>) {
    if (!data) return false;
    try {
      set(await localData({ ...data, ...patch }));
      say("Enregistré sur cet appareil.");
      return true;
    } catch (e) {
      say((e as Error).message);
      return false;
    }
  }
  if (!data)
    return <article>{msg || "Ouverture des données locales…"}</article>;
  const p = { data, save, edit, items };
  return (
    <div className="personal">
      <p>Sur cet appareil</p>
      <h1>Applications</h1>
      <div className="appGrid">
        {apps.map((app, k) => (
          <button
            key={app}
            aria-pressed={tab === k}
            onClick={() => {
              show(k);
              say("");
            }}
          >
            {app}
          </button>
        ))}
      </div>
      {msg && <div role="status">{msg}</div>}
      {tab > 0 && tab !== 1 && <h2>{apps[tab]}</h2>}
      {tab === 0 ? (
        <Planner {...p} />
      ) : tab === 1 ? (
        <Calendar {...p} />
      ) : tab === 2 ? (
        <Documents {...p} />
      ) : tab === 3 ? (
        <Projects {...p} />
      ) : tab === 4 ? (
        <>
          <button onClick={() => edit(fresh(3))}>Nouvel objectif</button>
          {items
            .filter((i) => kind(i) === 3)
            .map((i) => (
              <article key={i.id}>
                <button onClick={() => edit(i)}>{i.text}</button>
                <small>
                  {items.filter((t) => t.goalId === i.id).length} tâches
                  associées
                </small>
              </article>
            ))}
        </>
      ) : tab === 5 ? (
        <Communication {...p} />
      ) : tab === 6 ? (
        <Search {...p} />
      ) : (
        <Vault {...p} />
      )}
    </div>
  );
}
