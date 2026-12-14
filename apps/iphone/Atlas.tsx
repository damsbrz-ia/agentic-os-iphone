import {
  Component,
  useState,
  useMemo,
  useRef,
  useEffect,
  type ReactNode,
  type PointerEvent,
} from "react";
import { fold, labels, title, type Item } from "./core";
import { manager, flows, type Board, type Job } from "./orchestration";
import {
  hierarchy,
  memory,
  layouts,
  pageSize,
  type Model,
  type Dot,
} from "./mapData";
import { gpu, project, type Camera } from "./renderer";
const base = { yaw: 0, pitch: 0, x: 0, y: 0, scale: 1 };
const limit = (v: number, min: number, max: number) =>
  Math.max(min, Math.min(v, max));
export class Guard extends Component<{
  children: ReactNode;
  fallback: ReactNode;
}> {
  state = { broken: false };
  static getDerivedStateFromError() {
    return { broken: true };
  }
  render() {
    return this.state.broken ? this.props.fallback : this.props.children;
  }
}
function Stage({
  model,
  id,
  pick,
  flat,
  rescue,
  replay,
}: {
  model: Model;
  id: string;
  pick: (v: string) => void;
  flat: boolean;
  rescue: () => void;
  replay: number;
}) {
  const ref = useRef<HTMLCanvasElement>(null),
    engine = useRef<ReturnType<typeof gpu> | null>(null);
  const [cam, move] = useState<Camera>(base),
    [pan, setPan] = useState(false);
  const fingers = useRef(new Map<number, number[]>()),
    drag = useRef(false),
    frame = useRef(0),
    pending = useRef(base);
  const points = project(model.nodes, cam, flat),
    map = new Map(points.map((n) => [n.id, n]));
  const active = map.get(id);
  const edges = model.edges.slice(0, 800);
  useEffect(() => {
    const canvas = ref.current;
    if (flat || !canvas) return;
    function lost(e: Event) {
      e.preventDefault();
      rescue();
    }
    canvas.addEventListener("webglcontextlost", lost);
    try {
      engine.current = gpu(canvas);
    } catch {
      rescue();
    }
    return () => {
      canvas.removeEventListener("webglcontextlost", lost);
      engine.current?.dispose();
      engine.current = null;
    };
  }, [flat]);
  useEffect(() => {
    try {
      engine.current?.draw(points, edges, id);
    } catch {
      rescue();
    }
  });
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  function change(c: Camera) {
    pending.current = {
      ...c,
      scale: limit(c.scale, 0.52, 4),
      pitch: limit(c.pitch, -1.35, 1.35),
      x: limit(c.x, -640, 640),
      y: limit(c.y, -640, 640),
    };
    if (!frame.current)
      frame.current = requestAnimationFrame(() => {
        move(pending.current);
        frame.current = 0;
      });
  }
  function at(e: PointerEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    return [
      ((e.clientX - rect.left) * 360) / rect.width,
      ((e.clientY - rect.top) * 360) / rect.height,
    ];
  }
  function slide(e: PointerEvent<HTMLDivElement>) {
    const old = fingers.current.get(e.pointerId);
    if (!old) return;
    const p = at(e),
      dx = p[0] - old[0],
      dy = p[1] - old[1],
      c = pending.current;
    if (!drag.current && Math.hypot(dx, dy) < 4) return;
    drag.current = true;
    fingers.current.set(e.pointerId, p);
    const other = [...fingers.current.values()].find((v) => v !== p);
    if (other) {
      const dist = (q: number[]) =>
        Math.max(4, Math.hypot(q[0] - other[0], q[1] - other[1]));
      change({
        ...c,
        scale: (c.scale * dist(p)) / dist(old),
        x: c.x + dx / 2,
        y: c.y + dy / 2,
      });
    } else if (flat || pan) change({ ...c, x: c.x + dx, y: c.y + dy });
    else change({ ...c, yaw: c.yaw + dx * 0.012, pitch: c.pitch + dy * 0.012 });
  }
  const events = active?.job;
  const path = events
    ? (["Damien", "CEO Agent", manager(events.agent), events.agent, events.id]
        .map((k) => map.get(k))
        .filter(Boolean) as Dot[])
    : [];
  return (
    <>
      <div
        className="graph"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          fingers.current.set(e.pointerId, at(e));
          drag.current = fingers.current.size > 1;
        }}
        onPointerMove={slide}
        onLostPointerCapture={(e) => fingers.current.delete(e.pointerId)}
        onPointerUp={(e) => {
          fingers.current.delete(e.pointerId);
          if (drag.current) return;
          const [x, y] = at(e),
            dist = (d: Dot) => Math.hypot(x - d.x, y - d.y);
          const hit = points
            .filter((d) => dist(d) < Math.max(16, d.r))
            .sort((a, b) => dist(a) - dist(b))[0];
          if (hit) pick(hit.id);
        }}
      >
        {!flat && (
          <canvas
            ref={ref}
            width={Math.min(800, Math.round(380 * devicePixelRatio))}
            height={Math.min(800, Math.round(380 * devicePixelRatio))}
          />
        )}
        <svg viewBox="0 0 360 360" aria-hidden="true">
          {flat &&
            edges.map(({ a, b }, i) => (
              <line
                key={i}
                x1={map.get(a)!.x}
                y1={map.get(a)!.y}
                x2={map.get(b)!.x}
                y2={map.get(b)!.y}
                stroke={a === id || b === id ? "#ffd89c" : "#eed6e15c"}
              />
            ))}
          {flat &&
            points.map((d) => (
              <circle
                key={d.id}
                data-id={d.id}
                cx={d.x}
                cy={d.y}
                r={d.r}
                fill={d.color}
              />
            ))}
          {active && (
            <g>
              <circle
                cx={active.x}
                cy={active.y}
                r={active.r + 6}
                fill="none"
                stroke="#ffe2aa"
                strokeDasharray="3 2"
              />
              <text
                x={limit(active.x, 82, 278)}
                y={limit(active.y - 20, 20, 350)}
                textAnchor="middle"
              >
                {active.name.slice(0, 21)}
              </text>
            </g>
          )}
          {events &&
            events.log.some((l) => l.event.includes("CEO Agent →")) &&
            replay > 0 && (
              <polyline
                key={replay}
                points={path.map((p) => p.x + "," + p.y).join(" ")}
                pathLength="1"
                className="trace"
              />
            )}
        </svg>
        <span>
          {flat ? "2D" : "3D"} · {Math.round(cam.scale * 100)} %
        </span>
      </div>
      <div className="tools">
        <button
          aria-label="Dézoomer"
          onClick={() => change({ ...cam, scale: cam.scale / 1.3 })}
        >
          −
        </button>
        <button
          aria-label="Zoomer"
          onClick={() => change({ ...cam, scale: cam.scale * 1.3 })}
        >
          ＋
        </button>
        {!flat && (
          <button aria-pressed={pan} onClick={() => setPan(!pan)}>
            {pan ? "Déplacer" : "Rotation"}
          </button>
        )}
        <button onClick={() => change(base)}>Recentrer</button>
      </div>
      {edges.length !== model.edges.length && (
        <small>
          Tracé limité aux 800 premiers liens. Tous restent consultables.
        </small>
      )}
    </>
  );
}
function Journal({ job, items }: { job: Job; items: Item[] }) {
  const skill = items.find((i) => i.id === job.skill);
  return (
    <details>
      <summary>
        {job.status} · {job.request.slice(0, 70)}
      </summary>
      {skill && (
        <details>
          <summary>{title(skill)}</summary>
          <pre>{skill.text}</pre>
        </details>
      )}
      {job.deps.map((d) => (
        <div key={d}>Prérequis · {d.slice(0, 6)}</div>
      ))}
      {job.log.map((l, i) => (
        <div key={i}>
          {new Date(l.at).toLocaleString("fr-FR", { timeZone: "Europe/Paris" })}{" "}
          · {l.event}
        </div>
      ))}
      {job.result && <pre>{job.result}</pre>}
    </details>
  );
}
export function Atlas({
  brain,
  items,
  board,
  edit,
  go,
}: {
  brain: boolean;
  items: Item[];
  board: Board;
  edit: (i: Item) => void;
  go: (k: number) => void;
}) {
  const [query, search] = useState(""),
    [group, filter] = useState(0),
    [layout, arrange] = useState(0),
    [page, setPage] = useState(0),
    [id, pick] = useState(""),
    [replay, play] = useState(0);
  const [failed, fail] = useState(false),
    [lite, setLite] = useState(() => {
      try {
        return localStorage.getItem("atlas-lite") === "1";
      } catch {
        return true;
      }
    });
  const model = useMemo(
    () =>
      brain
        ? memory(items, query, group, layout, page)
        : hierarchy(board, query, page),
    [brain, board, items, query, group, layout, page],
  );
  const { nodes, edges, total } = model;
  const node =
    nodes.find((d) => d.id === id) ||
    nodes.find((d) => !brain && query && fold(d.name).includes(fold(query))) ||
    (!brain && query ? nodes.find((d) => d.job) : undefined) ||
    nodes[0];
  const selected = node?.id;
  const related = edges.filter((e) => e.a === selected || e.b === selected);
  const jobs = board.jobs.filter((j) =>
    node?.job
      ? j.id === selected
      : node?.role === "Manager"
        ? manager(j.agent) === selected
        : node?.role === "Spécialiste"
          ? j.agent === selected
          : true,
  );
  const flat = failed || lite;
  function select(value: string) {
    pick(value);
    play(0);
  }
  return (
    <div className="atlas">
      <p>Agentic OS / {brain ? "Mémoire" : "Orchestration"}</p>
      <h1>{brain ? "Deuxième cerveau" : "Mission Control"}</h1>
      <div className="tools">
        <button onClick={() => go(brain ? 5 : 6)}>
          {brain ? "Mission Control" : "Galaxie"}
        </button>
        <button
          onClick={() => {
            try {
              localStorage.setItem("atlas-lite", flat ? "0" : "1");
            } catch {}
            setLite(!flat);
            fail(false);
          }}
        >
          {failed ? "Réessayer la 3D" : flat ? "Mode 3D" : "Mode 2D"}
        </button>
      </div>
      {failed && (
        <div role="status">
          Secours 2D · WebGL indisponible. Tes données restent accessibles.
        </div>
      )}
      <input
        type="search"
        aria-label="Rechercher sur la carte"
        placeholder={
          brain ? "Titre, texte ou étiquette" : "Profil, mission ou statut"
        }
        value={query}
        onChange={(e) => {
          search(e.target.value);
          select("");
          setPage(0);
        }}
      />
      {brain && (
        <div className="tools">
          <select
            aria-label="Catégorie"
            value={group}
            onChange={(e) => {
              filter(+e.target.value);
              setPage(0);
              select("");
            }}
          >
            <option value="-1">Mes fiches</option>
            {labels.map((l, k) => (
              <option key={l} value={k}>
                {k ? l : "Tout"}
              </option>
            ))}
          </select>
          <select
            aria-label="Disposition"
            value={layout}
            onChange={(e) => arrange(+e.target.value)}
          >
            {layouts.map((l, k) => (
              <option key={l} value={k}>
                {l}
              </option>
            ))}
          </select>
        </div>
      )}
      <small>
        {brain ? total + " éléments" : "32 profils · " + total + " mission(s)"}{" "}
        · {edges.length} relations
      </small>
      {node ? (
        <>
          <Stage
            key={layout + "-" + page}
            model={model}
            id={selected}
            pick={select}
            flat={flat}
            rescue={() => fail(true)}
            replay={replay}
          />
          {!brain && (
            <div className="legend">
              <span>Direction</span>
              <span>Managers</span>
              <span>Spécialistes</span>
            </div>
          )}
          <small>
            {flat
              ? "Glisse pour déplacer."
              : "Glisse pour tourner ou active le déplacement."}{" "}
            Pince pour zoomer. Touche un point pour le consulter.
          </small>
          {total > pageSize && (
            <div className="tools">
              <button disabled={!page} onClick={() => setPage(page - 1)}>
                Précédent
              </button>
              {page + 1} / {Math.ceil(total / pageSize)}
              <button
                disabled={(page + 1) * pageSize >= total}
                onClick={() => setPage(page + 1)}
              >
                Suivant
              </button>
            </div>
          )}
          <select
            aria-label="Sélection du point"
            value={selected}
            onChange={(e) => select(e.target.value)}
          >
            {nodes.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
          <div className="inspector">
            <small>
              {node.role}{" "}
              {board.disabled.includes(selected) ? "· Suspendu" : ""}
            </small>
            <h2>{node.name}</h2>
            {node.item ? (
              <>
                <small>
                  {node.item.source
                    ? "Document du dépôt"
                    : new Date(node.item.date).toLocaleString("fr-FR", {
                        timeZone: "Europe/Paris",
                      })}{" "}
                  · {node.item.tags}
                </small>
                <pre>{node.item.text.slice(0, 400)}</pre>
                <button onClick={() => edit(node.item!)}>
                  Ouvrir la fiche
                </button>
              </>
            ) : (
              <>
                {node.job && (
                  <div>
                    {node.job.status} · {node.job.agent}
                  </div>
                )}
                {node.job && (
                  <button onClick={() => play(replay + 1)}>
                    Rejouer l’affectation
                  </button>
                )}
                {node.role === "Spécialiste" && (
                  <div>
                    {Object.values(flows)
                      .filter((f) => f.agent === selected && f.scope)
                      .map((f) => (
                        <div key={f.label}>
                          {f.label} · {f.access} · {f.guide}
                        </div>
                      ))}
                    {Object.values(flows)
                      .filter((f) => f.agent === selected && f.scope)
                      .map((f) => {
                        const guide = items.find(
                          (i) =>
                            i.source === "Workflows/" + f.guide + ".md" ||
                            i.source ===
                              ".agents/skills/" + f.guide + "/SKILL.md",
                        );
                        return guide ? (
                          <details key={f.guide}>
                            <summary>Consulter le guide · {f.guide}</summary>
                            <pre>{guide.text}</pre>
                          </details>
                        ) : null;
                      })}
                    Les profils sans règle locale nécessitent un transfert
                    manuel. Les consignes et compétences Codex sont associées à
                    chaque mission autorisée.
                  </div>
                )}
                <h3>Missions et journaux · {jobs.length}</h3>
                {jobs.map((j) => (
                  <Journal key={j.id} job={j} items={items} />
                ))}
                <button onClick={() => go(4)}>Gérer dans Assistant</button>
              </>
            )}
            <h3>Relations · {related.length}</h3>
            {related.map(({ a, b, why }, k) => {
              const other = nodes.find(
                (d) => d.id === (a === selected ? b : a),
              )!;
              return (
                <button key={k} onClick={() => select(other.id)}>
                  {other.name} · {why}
                </button>
              );
            })}
          </div>
        </>
      ) : (
        <article>Aucun élément dans cette sélection.</article>
      )}
      <small>
        {brain
          ? "La chronologie exclut les modèles sans date. Les liens viennent des fichiers cités, des objectifs, des références [[titre]] et des étiquettes communes, reliées à une fiche de référence. Les dispositions changent uniquement les positions."
          : "Les traits fixes indiquent la hiérarchie, les affectations et les dépendances. Seule une affectation enregistrée peut être rejouée."}{" "}
        Les liens sont calculés sur la page affichée.
      </small>
    </div>
  );
}
