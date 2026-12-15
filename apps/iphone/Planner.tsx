import { useState } from "react";
import {
  calendarFile,
  changes,
  hours,
  merge,
  minutes,
  pad,
  parseRoster,
  today,
  valid,
  type Shift,
} from "./schedule";
import { extract, fileOut } from "./extraction";
import type { Personal } from "./privateStore";
export type Props = {
  data: Personal;
  save: (patch: Partial<Personal>) => Promise<boolean>;
};
export function codeMap(s: string) {
  const codes: Record<string, string> = {};
  for (const line of s.trim().split("\n")) {
    const [k, v, extra] = line.trim().toUpperCase().split(/\s+/);
    if (
      !/^[A-Z0-9]{1,6}$/.test(k) ||
      !v ||
      !minutes(v) ||
      extra ||
      Object.hasOwn(codes, k) ||
      ["R", "REPOS", "RH", "OFF"].includes(k)
    )
      throw Error(
        "Chaque code doit être unique, suivi de HH:MM-HH:MM. R est réservé au repos.",
      );
    codes[k] = v;
  }
  return codes;
}
function dateLabel(s: string) {
  return new Date(s + "T12:00Z").toLocaleDateString("fr-FR", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
export function Export({
  rows,
  revision,
}: {
  rows: Shift[];
  revision: number;
}) {
  const active = rows.filter((r) => r.time !== "repos");
  return (
    <button
      disabled={!active.length}
      onClick={() => {
        if (
          confirm(
            "Exporter " +
              active.length +
              " événement(s) validé(s) vers un fichier ICS ? Vérifie les doublons dans Calendrier.",
          )
        )
          fileOut(
            "calendrier.ics",
            calendarFile(active, revision),
            "text/calendar;charset=utf-8",
          );
      }}
    >
      Exporter pour Calendrier Apple
    </button>
  );
}
export function Planner({ data, save }: Props) {
  const [name, setName] = useState(data.name),
    [codes, setCodes] = useState(data.codes),
    [month, setMonth] = useState(today().slice(0, 7)),
    [raw, text] = useState(""),
    [draft, set] = useState<Shift[]>([]),
    [error, warn] = useState(""),
    [busy, status] = useState(""),
    [approved, approve] = useState(false),
    [force, ocr] = useState(false),
    [selected, select] = useState(0);
  const current = data.versions[0]?.rows || [];
  function clear() {
    approve(false);
    set([]);
    warn("");
  }
  function analyse(input: string) {
    clear();
    try {
      set(parseRoster(input, name, month, codeMap(codes)));
    } catch (e) {
      warn((e as Error).message);
    }
  }
  async function read(f?: File) {
    if (!f) return;
    clear();
    text("");
    status("Lecture locale…");
    try {
      const result = await extract(f, status, force);
      text(result);
      analyse(result);
    } catch (e) {
      warn(
        "Lecture impossible. " +
          (e as Error).message +
          " Tu peux corriger ou coller le texte.",
      );
    } finally {
      status("");
    }
  }
  const diff = changes(draft, current);
  const history = data.versions[selected];
  const previous = data.versions[selected + 1]?.rows || [];
  const versionDiff = changes(history?.rows || [], previous);
  return (
    <>
      <p>McDonald’s · Planning</p>
      <h2>Mes services</h2>
      <fieldset disabled={!!busy}>
        <label>
          Prénom à rechercher
          <input
            autoComplete="off"
            value={name}
            onChange={(e) => {
              clear();
              setName(e.target.value);
            }}
          />
        </label>
        <label>
          Mois de référence
          <input
            type="month"
            value={month}
            onChange={(e) => {
              clear();
              setMonth(e.target.value);
            }}
          />
        </label>
        <details>
          <summary>Codes et horaires à vérifier</summary>
          <small>
            Exemples modifiables. Utilise R pour un repos explicite.
          </small>
          <textarea
            rows={4}
            aria-label="Codes horaires"
            value={codes}
            onChange={(e) => {
              clear();
              setCodes(e.target.value);
            }}
          />
          <button
            onClick={() => {
              try {
                codeMap(codes);
                warn("");
                save({ codes, name: name.trim() });
              } catch (e) {
                warn((e as Error).message);
              }
            }}
          >
            Enregistrer les réglages
          </button>
        </details>
        <label>
          <input
            type="checkbox"
            checked={force}
            onChange={(e) => ocr(e.target.checked)}
          />{" "}
          Forcer l’OCR sur le PDF
        </label>
        <label>
          Importer le planning
          <input
            type="file"
            accept=".pdf,image/*"
            onChange={(e) => {
              read(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
        <small>
          PDF ou image. Une ligne de dates, puis une ligne avec le prénom et un
          horaire par date. Le texte brut reste temporaire.
        </small>
        <textarea
          aria-label="Texte du planning"
          rows={6}
          placeholder={"01/05  02/05  03/05\nPrénom  O  R  16:00-01:30"}
          value={raw}
          onChange={(e) => {
            clear();
            text(e.target.value);
          }}
        />
        <button onClick={() => analyse(raw)}>Analyser ma ligne</button>
      </fieldset>
      {busy && <div role="status">{busy}</div>}
      {error && <div role="alert">{error}</div>}
      {!!draft.length && (
        <div className="sheet">
          <h3>Comparaison avant validation</h3>
          <small>
            Contrôle chaque colonne sur l’original, notamment les dates et les
            repos. Les jours absents sont conservés.
          </small>
          {draft.map((r, i) => (
            <div className="change" key={r.day}>
              <strong>
                {dateLabel(r.day)} · {diff[i]}
              </strong>
              <div>
                {current.find((p) => p.day === r.day)?.time || "—"} → {r.time}
              </div>
            </div>
          ))}
          <div>
            {hours(draft.reduce((n, r) => n + minutes(r.time), 0))} sur les
            jours lus, hors déduction des pauses.
          </div>
          <label>
            <input
              type="checkbox"
              checked={approved}
              onChange={(e) => approve(e.target.checked)}
            />{" "}
            J’ai vérifié les dates et horaires
          </label>
          <button
            disabled={!approved}
            onClick={async () => {
              const rows = merge(current, draft);
              if (
                await save({
                  name: name.trim(),
                  codes,
                  versions: [
                    { at: new Date().toISOString(), rows },
                    ...data.versions,
                  ],
                })
              ) {
                clear();
                text("");
                setMonth(draft[0].day.slice(0, 7));
                select(0);
              }
            }}
          >
            Valider mon planning
          </button>
        </div>
      )}
      {history && (
        <div className="sheet">
          <h3>Versions validées</h3>
          <select
            aria-label="Historique du planning"
            value={selected}
            onChange={(e) => select(+e.target.value)}
          >
            {data.versions.map((v, k) => (
              <option value={k} key={v.at}>
                Version {data.versions.length - k} ·{" "}
                {new Date(v.at).toLocaleString("fr-FR")}
              </option>
            ))}
          </select>
          {history.rows
            .filter((r) => r.day.startsWith(month))
            .map((r) => (
              <div key={r.day} className="change">
                {dateLabel(r.day)} · {r.time} ·{" "}
                {versionDiff[history.rows.indexOf(r)]}
              </div>
            ))}
          {!selected && (
            <Export
              rows={current.filter((r) => r.day.startsWith(month))}
              revision={data.rev}
            />
          )}
          <small>
            Seul le mois sélectionné est exporté. Les suppressions et anciennes
            versions restent à gérer dans Calendrier.
          </small>
          <button
            onClick={async () => {
              if (
                confirm(
                  "Effacer toutes les versions du planning et le prénom sur cet appareil ?",
                ) &&
                (await save({ versions: [], name: "" }))
              ) {
                clear();
                text("");
                select(0);
                setName("");
              }
            }}
          >
            Effacer mon historique de planning
          </button>
        </div>
      )}
    </>
  );
}
function sleepLabel(r: Shift, data: Personal) {
  const [h, m] = r.time.slice(0, 5).split(":").map(Number);
  const d = new Date(r.day + "T00:00:00Z");
  d.setUTCMinutes(h * 60 + m - data.wake - data.sleep * 60);
  return (
    "Coucher indicatif le " +
    d.toLocaleString("fr-FR", {
      timeZone: "UTC",
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    })
  );
}
export function Calendar({ data, save }: Props) {
  const [date, day] = useState(today()),
    [month, view] = useState(today().slice(0, 7)),
    [label, name] = useState(""),
    [start, from] = useState("12:00"),
    [end, to] = useState("13:00");
  const shifts = data.versions[0]?.rows || [];
  const rows = [...shifts, ...data.events]
    .filter((r) => r.day.startsWith(month) && r.time !== "repos")
    .sort((a, b) => (a.day + a.time).localeCompare(b.day + b.time));
  const first = new Date(month + "-01T12:00Z");
  const count = new Date(
    Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0),
  ).getUTCDate();
  const event = { day: date, time: start + "-" + end, label: label.trim() };
  return (
    <>
      <h2>Calendrier</h2>
      <input
        aria-label="Mois affiché"
        type="month"
        value={month}
        onChange={(e) => {
          if (valid(e.target.value + "-01")) view(e.target.value);
        }}
      />
      <div className="days">
        {"LMMJVSD".split("").map((d, i) => (
          <span key={i}>{d}</span>
        ))}
        {Array.from({ length: count }, (_, i) => {
          const iso = month + "-" + pad(i + 1);
          return (
            <button
              key={i}
              style={i ? {} : { gridColumn: ((first.getUTCDay() + 6) % 7) + 1 }}
              aria-pressed={date === iso}
              className={rows.some((r) => r.day === iso) ? "marked" : ""}
              onClick={() => day(iso)}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
      <h3>
        {hours(
          rows.filter((r) => !r.label).reduce((n, r) => n + minutes(r.time), 0),
        )}{" "}
        de travail planifiées
      </h3>
      <details>
        <summary>Sommeil et préparation</summary>
        <label>
          Sommeil souhaité (heures)
          <select
            value={data.sleep}
            onChange={(e) => save({ sleep: +e.target.value })}
          >
            {[5, 6, 7, 8, 9, 10].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <label>
          Préparation et trajet (minutes)
          <select
            value={data.wake}
            onChange={(e) => save({ wake: +e.target.value })}
          >
            {[0, 30, 60, 90, 120, 150, 180].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
      </details>
      {rows.map((r, i) => (
        <article key={i}>
          <strong>
            {dateLabel(r.day)} · {r.label || "McDo"}
          </strong>
          <div>
            {r.time}
            {r.time.slice(6) <= r.time.slice(0, 5) ? " (+1 jour)" : ""}
          </div>
          {!r.label ? (
            <small>{sleepLabel(r, data)}</small>
          ) : (
            <button
              onClick={() =>
                confirm("Supprimer cette activité ?") &&
                save({ events: data.events.filter((v) => v !== r) })
              }
            >
              Supprimer
            </button>
          )}
        </article>
      ))}
      <Export rows={rows} revision={data.rev} />
      <h3>Activité personnelle</h3>
      <label>
        Intitulé
        <input value={label} onChange={(e) => name(e.target.value)} />
      </label>
      <label>
        Date
        <input type="date" value={date} onChange={(e) => day(e.target.value)} />
      </label>
      <div className="tools">
        <input
          type="time"
          aria-label="Début"
          value={start}
          onChange={(e) => from(e.target.value)}
        />
        <input
          aria-label="Fin"
          type="time"
          value={end}
          onChange={(e) => to(e.target.value)}
        />
      </div>
      <button
        disabled={
          !event.label ||
          !valid(date) ||
          !minutes(event.time) ||
          data.events.some(
            (e) =>
              e.day === date &&
              e.label === event.label &&
              e.time.startsWith(start),
          )
        }
        onClick={async () => {
          if (await save({ events: [...data.events, event] })) {
            view(date.slice(0, 7));
            name("");
          }
        }}
      >
        Valider l’activité
      </button>
      <small>
        L’export prépare un fichier ICS. Confirme son import dans Calendrier. Il
        ne synchronise ni ne supprime les anciens événements.
      </small>
    </>
  );
}
