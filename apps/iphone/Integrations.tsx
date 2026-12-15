import guide from "../../PHASE_6.md?raw";
import { useEffect, useRef, useState } from "react";
import { type Item, kind, fresh } from "./core";
import { calculate } from "./orchestration";
import { today } from "./schedule";
import {
  type Server,
  endpoint,
  handoff,
  inspectServer,
  readResponse,
} from "./bridges";
import "./personal.css";
const key = "agentic-mcp-1";
function Servers() {
  const [servers, set] = useState<Server[]>(() =>
    JSON.parse(localStorage.getItem(key) || "[]"),
  );
  const [editing, change] = useState("");
  const [name, label] = useState(""),
    [url, address] = useState(""),
    [busy, check] = useState(""),
    [message, say] = useState("");
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  function save(list: Server[]) {
    try {
      localStorage.setItem(key, JSON.stringify(list));
      set(list);
      say("");
      return true;
    } catch {
      say("Stockage indisponible.");
      return false;
    }
  }
  async function inspect(s: Server) {
    if (
      controller.current ||
      !confirm(
        "Interroger " +
          s.url +
          " ? Ce serveur recevra ton adresse IP et les requêtes de découverte. Vérifie sa gratuité. Aucun outil ne sera exécuté.",
      )
    )
      return;
    const c = new AbortController();
    controller.current = c;
    const timer = setTimeout(() => c.abort(), 12000);
    check(s.url);
    try {
      const result = await inspectServer(s.url, c.signal);
      save(servers.map((row) => (row === s ? { ...row, ...result } : row)));
    } catch (e) {
      save(
        servers.map((row) =>
          row === s
            ? {
                ...row,
                error: c.signal.aborted
                  ? "Délai dépassé ou test annulé."
                  : e instanceof TypeError
                    ? "Réseau, redirection ou CORS refusé."
                    : (e as Error).message,
              }
            : row,
        ),
      );
    } finally {
      clearTimeout(timer);
      controller.current = null;
      check("");
    }
  }
  return (
    <article>
      <h3>À distance · MCP</h3>
      <small>
        Découverte sur demande · HTTPS public, JSON, version 2025-06-18. Aucun
        accès aux notes. Les serveurs locaux stdio sont désactivés.
      </small>
      <fieldset disabled={!!busy}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            try {
              const path = endpoint(url.trim());
              if (
                !name.trim() ||
                servers.some((s) => s.url === path && s.url !== editing)
              )
                throw Error("Nom manquant ou serveur déjà enregistré.");
              const profile = { url: path, name: name.trim() };
              if (
                save(
                  editing
                    ? servers.map((s) =>
                        s.url === editing
                          ? s.url === path
                            ? { ...s, ...profile }
                            : profile
                          : s,
                      )
                    : [...servers, profile],
                )
              ) {
                change("");
                address("");
                label("");
              }
            } catch {
              say(
                "Vérifie le nom et l’adresse HTTPS publique, unique, sans paramètres ni identifiants.",
              );
            }
          }}
        >
          <label>
            Nom du serveur
            <input
              required
              id="serverName"
              maxLength={70}
              value={name}
              onChange={(e) => label(e.target.value)}
            />
          </label>
          <label>
            Adresse MCP
            <input
              required
              maxLength={400}
              autoCapitalize="none"
              placeholder="https://exemple.org/mcp"
              value={url}
              onChange={(e) => address(e.target.value)}
            />
          </label>
          <small>
            Ne saisis aucun secret, même dans le chemin. Les adresses restent en
            clair sur cet appareil.
          </small>
          <button>
            {editing
              ? "Enregistrer les modifications"
              : "Ajouter sans connexion"}
          </button>
          {editing && (
            <button
              type="button"
              onClick={() => {
                change("");
                label("");
                address("");
              }}
            >
              Annuler
            </button>
          )}
        </form>
        {message && <p role="alert">{message}</p>}
        {servers.map((s) => (
          <section key={s.url}>
            <h4>{s.name}</h4>
            <small>{s.url}</small>
            <b>
              {busy === s.url
                ? "Test en cours…"
                : s.error
                  ? "Échec · " + s.error
                  : s.last
                    ? "Dernier test réussi"
                    : "Non testé"}
            </b>
            <small>
              Dernière connexion réussie ·{" "}
              {s.last ? new Date(s.last).toLocaleString("fr-FR") : "aucune"}
              <br />
              Permission · lire le catalogue uniquement. Données envoyées ·
              identité technique du client et version du protocole.
            </small>
            {s.last && (
              <p>
                Dernières capacités · {s.features?.join(", ") || "aucune"}
                <br />
                Outils déclarés · {s.tools?.join(", ") || "aucun"}
              </p>
            )}
            <button onClick={() => inspect(s)}>Tester le serveur</button>
            <button
              onClick={() => {
                label(s.name);
                address(s.url);
                change(s.url);
                document.getElementById("serverName")?.focus();
              }}
            >
              Modifier le profil
            </button>
            <button
              disabled={editing === s.url}
              onClick={() => save(servers.filter((x) => x !== s))}
            >
              Oublier
            </button>
          </section>
        ))}
      </fieldset>
    </article>
  );
}
export default function Integrations({
  items,
  go,
  edit,
}: {
  items: Item[];
  go: (k: number) => void;
  edit: (i: Item) => void;
}) {
  const [text, write] = useState(""),
    [shortcut, rename] = useState("Assistant texte"),
    [vault, choose] = useState(""),
    [msg, say] = useState(""),
    [response, show] = useState<ReturnType<typeof readResponse>>();
  const [brief, run] = useState(location.hash === "#briefing");
  useEffect(() => {
    const onHash = () => {
      if (location.hash === "#briefing") run(true);
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  const lines =
    calculate(
      { flow: "briefing", request: "" },
      items.filter((i) => kind(i) === 1),
      today(),
    ) || [];
  function send(mode: "shortcut" | "vault", name: string) {
    try {
      const uri = handoff(mode, name, text);
      if (
        confirm(
          "Transmettre à " +
            name +
            " via " +
            (mode === "vault" ? "Obsidian" : "Raccourcis") +
            " ? Vérifie les actions et leur coût avant de continuer.\n\n" +
            text,
        )
      ) {
        say("Ouverture demandée. Vérifie le résultat dans l’autre app.");
        location.href = uri;
      }
    } catch (e) {
      say((e as Error).message);
    }
  }
  return (
    <main className="personal">
      <h2>Intégrations</h2>
      <small>
        Budget initial · 0 € — Aucun compte connecté par cette page. Aucun
        déclenchement en arrière-plan.
      </small>
      <details>
        <summary>Guide de configuration iPhone</summary>
        {guide
          .split("\n## ")
          .slice(1)
          .map((part) => {
            const [heading, ...paragraphs] = part.split("\n");
            return (
              <details key={heading}>
                <summary>{heading}</summary>
                {paragraphs.filter(Boolean).map((line, i) => (
                  <p key={i}>{line}</p>
                ))}
              </details>
            );
          })}
      </details>
      <article>
        <h3>Sur cet iPhone · premier plan</h3>
        <button onClick={() => run(true)}>Calculer mon briefing</button>
        <button onClick={() => go(4)}>Assistant et missions Codex</button>
        {brief && (
          <div>
            {lines.map((l, i) => (
              <p key={i}>{l}</p>
            ))}
          </div>
        )}
        <small>
          Pour « Lance Assistant », crée un raccourci Ouvrir les URL avec cette
          adresse.
        </small>
        <input
          aria-label="Adresse Assistant"
          readOnly
          onFocus={(e) => e.target.select()}
          value={location.origin + "/#assistant"}
        />
        <small>
          Remplace #assistant par #briefing pour ouvrir le calcul local.
        </small>
      </article>
      <article>
        <h3>Via Raccourcis · texte choisi</h3>
        <label>
          Texte à transmettre
          <textarea
            maxLength={1200}
            value={text}
            onChange={(e) => write(e.target.value)}
          />
        </label>
        <small>
          Évite les secrets. Le texte passe dans une URL entre applications.
        </small>
        <label>
          Nom du raccourci
          <input value={shortcut} onChange={(e) => rename(e.target.value)} />
        </label>
        <button onClick={() => send("shortcut", shortcut)}>
          Lancer le raccourci
        </button>
        <small>
          OpenAI via Apple Intelligence · option « Modèle Extension » à
          configurer dans Raccourcis si disponible. État, consommation et coût
          externes inconnus.
        </small>
        <h3>Obsidian</h3>
        <label>
          Nom du coffre
          <input value={vault} onChange={(e) => choose(e.target.value)} />
        </label>
        <button onClick={() => send("vault", vault)}>
          Créer dans Obsidian
        </button>
        <button onClick={() => go(14)}>Échanger un coffre ZIP</button>
        <p role="status">{msg}</p>
      </article>
      <Servers />
      <article>
        <h3>OpenAI Responses · hors connexion</h3>
        <small>
          API désactivée. Aucun appel ni clé. Relis une réponse JSON déjà
          obtenue. Les chiffres viennent du fichier, sans vérification de
          facturation.
        </small>
        <label>
          Importer une réponse JSON
          <input
            type="file"
            accept=".json"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              show(undefined);
              if (!f) return;
              try {
                if (f.size > 2000000) throw Error();
                show(readResponse(JSON.parse(await f.text())));
              } catch {
                alert("Réponse invalide, incomplète ou supérieure à 2 Mo.");
              }
            }}
          />
        </label>
        {response && (
          <>
            <small>
              {response.model} · {response.tokens ?? "Nombre inconnu de"} jetons
              · coût inconnu
            </small>
            <p>{response.answer}</p>
            <button onClick={() => edit(fresh(2, response.answer))}>
              Préparer une note
            </button>
          </>
        )}
      </article>
    </main>
  );
}
