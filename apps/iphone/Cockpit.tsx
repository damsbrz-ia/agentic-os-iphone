import { localData } from "./privateStore";
import { today } from "./schedule";
import { disconnected } from "./adapters";
import { useEffect, useRef, useState } from "react";
import { agents, manager, finished, flows, type Board } from "./orchestration";
import { transaction } from "./missionStore";
import { kind, type Item } from "./core";

const paths = [
  "M3 10 12 3 21 10V21H15V14H9V21H3Z",
  "M4 5H20V21H4ZM8 3V7M16 3V7M8 13L11 16L16 10",
  "M5 3H19V16L14 21H5ZM14 21V16H19M8 8H16M8 12H13",
  "M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z",
  "M12 2Q14 10 22 12Q14 14 12 22Q10 14 2 12Q10 10 12 2Z",
  "M12 6V12M4 16V12H20V16M10 2H14V6H10ZM2 16H6V20H2ZM10 16H14V20H10ZM18 16H22V20H18ZM12 12V16",
  "M3 14C0 3 21 1 21 10S5 23 5 15S18 7 15 13S6 12 12 10",
];
export function Icon({ n }: { n: number }) {
  return (
    <svg
      aria-hidden="true"
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.55"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path d={paths[n]} />
    </svg>
  );
}

export function useBoard(tab: number) {
  const [board, set] = useState<Board>(),
    [error, warn] = useState(false);
  useEffect(() => {
    let alive = true;
    const load = () => {
      if (!document.hidden)
        transaction()
          .then((b) => {
            if (alive) {
              set(b);
              warn(false);
            }
          })
          .catch(() => {
            if (alive) warn(true);
          });
    };
    load();
    document.addEventListener("visibilitychange", load);
    return () => {
      alive = false;
      document.removeEventListener("visibilitychange", load);
    };
  }, [tab]);
  return { board, error };
}
export function activity(board?: Board) {
  if (!board) return "Initialisation";
  const pending = board.jobs.filter((j) => !finished(j));
  if (pending.some((j) => j.status === "Échouée")) return "Erreur";
  if (pending.some((j) => j.status === "En vérification"))
    return "Vérification";
  if (pending.some((j) => j.status === "En attente d’autorisation"))
    return "Validation requise";
  return pending.length ? pending[0].status : "Veille";
}
export function Core({
  state,
  meter,
}: {
  state: string;
  meter?: AnalyserNode;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let ctx: CanvasRenderingContext2D | null;
    try {
      ctx = canvas.getContext("2d");
    } catch {
      return;
    }
    if (!ctx) return;
    const c = ctx;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const wait = state === "Veille",
      error = state === "Erreur";
    const tone = error
      ? "255,100,81"
      : state === "Validation requise"
        ? "255,185,96"
        : "255,212,163";
    let frame = 0,
      last = -100,
      visible = true;
    c.setTransform(2, 0, 0, 2, 160, 160);
    const glow = c.createRadialGradient(-7, -8, 0, 0, 0, 64);
    glow.addColorStop(0, "#fff9e4");
    glow.addColorStop(0.09, "#ffdea6");
    glow.addColorStop(0.3, "#ec7665");
    glow.addColorStop(0.57, "#ad2a5666");
    glow.addColorStop(1, "#da497000");
    const samples = new Uint8Array(256);
    function draw(ms: number) {
      let amplitude = 0;
      if (meter && !motion.matches) {
        meter.getByteTimeDomainData(samples);
        let total = 0;
        for (const v of samples) total += ((v - 128) / 128) ** 2;
        amplitude = Math.min(1, Math.sqrt(total / samples.length) * 6);
      }
      c.setTransform(
        2 + amplitude * 0.35,
        0,
        0,
        2 + amplitude * 0.35,
        160,
        160,
      );

      const t = motion.matches ? 0 : ms * (wait ? 0.00025 : 0.00065);
      c.clearRect(-80, -80, 160, 160);
      c.fillStyle = glow;
      c.fillRect(-80, -80, 160, 160);
      c.globalCompositeOperation = "lighter";
      for (let i = 0; i < 32; i++) {
        const a = t + i * 0.105,
          tilt = Math.sin(t * 0.72 + i * 0.16);
        c.beginPath();
        c.ellipse(
          0,
          0,
          38 + 7 * Math.cos(a * 2),
          12 + 24 * Math.abs(tilt),
          a,
          0,
          Math.PI * 2,
        );
        c.lineWidth = 0.55;
        c.strokeStyle =
          "rgba(" + tone + "," + (0.13 + 0.15 * Math.abs(tilt)) + ")";
        c.stroke();
      }
      for (let k = 0; k < 3; k++) {
        c.beginPath();
        c.ellipse(
          0,
          0,
          64 - k * 5,
          42 - k * 9,
          t * 0.5 + k * 1.05,
          0,
          Math.PI * 2,
        );
        c.strokeStyle = "rgba(" + tone + ",.43)";
        c.stroke();
      }
      for (let i = 0; i < 165; i++) {
        const a = i * 2.4 + t * (1 + (i % 4) * 0.11),
          z = Math.cos(a) * Math.sin(i * 31),
          r = 53 + 15 * Math.sin(i * 71);
        c.fillStyle = "rgba(" + tone + "," + (0.5 + 0.43 * z) + ")";
        c.beginPath();
        c.arc(
          r * Math.cos(a),
          r * Math.sin(a) * Math.cos(i * 31),
          0.6 + z * 0.46,
          0,
          Math.PI * 2,
        );
        c.fill();
      }
      c.globalCompositeOperation = "source-over";
    }
    function tick(ms: number) {
      if (ms - last >= (wait ? 64 : 32)) {
        draw(ms);
        last = ms;
      }
      frame = requestAnimationFrame(tick);
    }
    function resume() {
      cancelAnimationFrame(frame);
      if (!visible || document.hidden) return;
      draw(performance.now());
      if (!motion.matches) frame = requestAnimationFrame(tick);
    }
    const io =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver((e) => {
            if (visible === e[0].isIntersecting) return;
            visible = e[0].isIntersecting;
            resume();
          })
        : null;
    io?.observe(canvas);
    document.addEventListener("visibilitychange", resume);
    motion.addEventListener("change", resume);
    resume();
    return () => {
      io?.disconnect();
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", resume);
      motion.removeEventListener("change", resume);
    };
  }, [state, meter]);
  return (
    <canvas
      aria-hidden="true"
      className="orb"
      width="320"
      height="320"
      ref={ref}
    />
  );
}
export function Clock() {
  const [now, time] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => time(new Date()), 15000);
    return () => clearInterval(timer);
  }, []);
  return (
    <time>
      {now.toLocaleTimeString("fr-FR", {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Europe/Paris",
      })}
    </time>
  );
}
export const widgets = [
  "Noyau",
  "Progression",
  "Priorités",
  "Notes récentes",
  "Planning",
  "Objectifs",
  "Missions",
  "Agents disponibles",
  "Workflows",
  "Notifications",
  "Connexions",
];
export function useWidgets() {
  const [hidden, hide] = useState<number[]>(() => {
    try {
      const ids = JSON.parse(localStorage.getItem("widgets") || "[]");
      return Array.isArray(ids) ? ids : [];
    } catch {
      return [];
    }
  });
  const show = (n: number) => !hidden.includes(n);
  const prefs = (
    <details className="prefs">
      <summary>Personnaliser</summary>
      <div>
        {widgets.map((w, n) => (
          <label key={w}>
            <input
              type="checkbox"
              checked={show(n)}
              onChange={() => {
                const next = show(n)
                  ? [...hidden, n]
                  : hidden.filter((i) => i !== n);
                hide(next);
                try {
                  localStorage.setItem("widgets", JSON.stringify(next));
                } catch {}
              }}
            />
            {w}
          </label>
        ))}
      </div>
    </details>
  );
  return { show, prefs };
}
export function Hub({
  items,
  board,
  error,
  go,
  visible,
  offline,
}: {
  items: Item[];
  board?: Board;
  error: boolean;
  go: (k: number) => void;
  visible: (n: number) => boolean;
  offline: boolean;
}) {
  const [shift, setShift] = useState("");
  useEffect(() => {
    localData("shifts")
      .then((rows) => {
        const day = today();
        const next = rows.find((r) => r.day >= day && r.time !== "repos");
        if (next) setShift(next.day + " · " + next.time);
      })
      .catch(() => setShift("Planning indisponible"));
  }, []);
  const active = board?.jobs.filter((j) => !finished(j)) || [];
  const tasks = items
    .filter((i) => kind(i) === 1 && !i.done && i.due)
    .sort((a, b) => a.due!.localeCompare(b.due!));
  const goals = items.filter((i) => kind(i) === 3);
  const alerts = active.filter((j) =>
    [
      "Échouée",
      "En attente d’autorisation",
      "En vérification",
      "Bloquée",
    ].includes(j.status),
  );
  const available = agents.filter(
    (a) =>
      ![a, manager(a), "CEO Agent"].some((n) => board?.disabled.includes(n)),
  );
  const values = [
    shift ||
      (tasks[0] ? tasks[0].due + " · " + tasks[0].text : "Aucune échéance"),
    goals[0]?.text || "Aucun objectif",
    active.length ? active.length + " à suivre" : "File vide",
    available.length + " / " + agents.length + " profils actifs",
    Object.values(flows).filter((f) => f.scope).length + " règles locales",
    alerts.length + " à examiner",
    offline ? "Cache prêt · IA non connectée" : "IA non connectée",
  ];
  return (
    <>
      {visible(0) && (
        <button className="hero" onClick={() => go(4)}>
          <div>
            <span>NOYAU ASSISTANT</span>
            <strong>{error ? "Erreur" : activity(board)}</strong>
            <small>Mode local　↗</small>
          </div>
          <Core state={error ? "Erreur" : activity(board)} />
        </button>
      )}
      <div className="portals">
        {["Mission Control", "Deuxième cerveau"].map((l, k) => (
          <button key={l} onClick={() => go(5 + k)}>
            <Icon n={5 + k} />
            <span>{l}</span>
            <small>{k ? items.length + " éléments" : "Hiérarchie 3D"}　↗</small>
          </button>
        ))}
      </div>
      <div className="metrics">
        {values.map(
          (v, k) =>
            visible(k + 4) && (
              <button key={k} onClick={() => go([8, 11, 5, 5, 4, 4, 15][k])}>
                <small>{widgets[k + 4]}</small>
                <span>{[2, 3, 5].includes(k) && !board ? "—" : v}</span>
              </button>
            ),
        )}
      </div>
    </>
  );
}

// A short, opt-in sound meter. No MediaRecorder, network transport or speech recognition.
export function AssistantCore({ state }: { state: string }) {
  const [meter, set] = useState<AnalyserNode>(),
    [message, notify] = useState("");
  const session = useRef<
    { context: AudioContext; stream?: MediaStream; timer?: number } | undefined
  >(undefined);
  function stop() {
    const current = session.current;
    session.current = undefined;
    if (current) {
      clearTimeout(current.timer);
      current.stream?.getTracks().forEach((t) => t.stop());
      void current.context.close().catch(() => {});
    }
    set(undefined);
    notify("");
  }
  useEffect(() => {
    const hide = () => {
      if (document.hidden) stop();
    };
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", stop);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("pagehide", stop);
      stop();
    };
  }, []);
  async function start() {
    if (session.current) {
      stop();
      return;
    }
    try {
      const context = new AudioContext();
      const current: {
        context: AudioContext;
        stream?: MediaStream;
        timer?: number;
      } = { context };
      session.current = current;
      notify("Autorisation du micro demandée");
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (current !== session.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      current.stream = stream;
      stream.getAudioTracks()[0].onended = stop;
      current.timer = window.setTimeout(stop, 15000);
      await context.resume();
      if (current !== session.current) return;
      const analyser = context.createAnalyser();
      analyser.fftSize = 256;
      context.createMediaStreamSource(stream).connect(analyser);
      set(analyser);
      notify("Niveau sonore local · arrêt automatique après 15 s");
    } catch {
      stop();
      notify(
        "Micro indisponible ou refusé. Les commandes texte restent actives.",
      );
    }
  }
  const status = meter ? "Écoute" : state;
  return (
    <>
      <section className="hero compact">
        <div>
          <strong>{status}</strong>Mode local · 0 €<br />
          <span>{disconnected.name} · Aucun appel API</span>
        </div>
        <Core state={status} meter={meter} />
      </section>
      {typeof navigator.mediaDevices?.getUserMedia === "function" &&
        typeof AudioContext !== "undefined" && (
          <div className="mic">
            <button onClick={start}>
              {session.current ? "Couper le micro" : "Tester le micro"}
            </button>
            <small>
              {message || "Niveau sonore uniquement · sans enregistrement"}
            </small>
          </div>
        )}
    </>
  );
}
