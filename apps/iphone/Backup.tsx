import "./personal.css";
import { useState } from "react";
import { localData, type Personal, type Entry } from "./privateStore";
import { minutes, valid, type Shift } from "./schedule";
import { fileOut } from "./extraction";

const cap = 64 * 1024 * 1024;
const encoder = new TextEncoder();
async function derive(secret: string, salt: Uint8Array<ArrayBuffer>) {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", iterations: 600000, salt },
    key,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}
async function pack(data: Personal, secret: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16)),
    iv = crypto.getRandomValues(new Uint8Array(12));
  const files: File[] = [];
  const docs = data.docs.map(({ file, ...d }) => {
    if (file) files.push(file);
    return { ...d, size: file?.size };
  });
  const header = encoder.encode(JSON.stringify({ ...data, docs }));
  const length = new ArrayBuffer(4);
  new DataView(length).setUint32(0, header.length);
  const payload = new Blob([length, header, ...files]);
  if (payload.size > cap)
    throw Error(
      "Sauvegarde supérieure à 64 Mio. Exporte les documents séparément.",
    );
  const bytes = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    await derive(secret, salt),
    await payload.arrayBuffer(),
  );
  return new Blob(["AOS1", salt, iv, bytes]);
}
function check(condition: unknown): asserts condition {
  if (!condition) throw Error("Archive privée invalide ou incompatible.");
}
async function unpack(file: File, secret: string): Promise<Personal> {
  check(
    file.size <= cap + 48 &&
      file.size >= 52 &&
      (await file.slice(0, 4).text()) === "AOS1",
  );
  const raw = new Uint8Array(await file.arrayBuffer());
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: raw.slice(20, 32) },
    await derive(secret, raw.slice(4, 20)),
    raw.subarray(32),
  );
  let offset = 4 + new DataView(plain).getUint32(0);
  check(offset <= plain.byteLength);
  const data = JSON.parse(new TextDecoder().decode(plain.slice(4, offset)));
  const string = (v: unknown) => typeof v === "string";
  const shift = (s: Shift) =>
    s &&
    string(s.day) &&
    valid(s.day) &&
    string(s.time) &&
    Number.isFinite(minutes(s.time)) &&
    (s.label === undefined || string(s.label));
  check(
    string(data.name) &&
      string(data.codes) &&
      [5, 6, 7, 8, 9, 10].includes(data.sleep) &&
      [0, 30, 60, 90, 120, 150, 180].includes(data.wake),
  );
  check(
    Array.isArray(data.events) &&
      data.events.every(shift) &&
      Array.isArray(data.versions) &&
      data.versions.every(
        (v: Personal["versions"][number]) =>
          v &&
          string(v.at) &&
          Number.isFinite(Date.parse(v.at)) &&
          Array.isArray(v.rows) &&
          v.rows.every(shift),
      ),
  );
  function entries(list: Entry[]) {
    check(
      Array.isArray(list) &&
        new Set(list.map((x) => x.id)).size === list.length,
    );
    return list.map(({ id, name, text, group, goal, done }) => {
      check(
        [id, name, text, group].every(string) &&
          (goal === undefined || string(goal)) &&
          (done === undefined || typeof done === "boolean"),
      );
      return { id, name, text, group, goal, done };
    });
  }
  const docs = entries(data.docs).map((d, i) => {
    const size = data.docs[i].size;
    check(
      !/(^|[\\/])(\.\.|__proto__|constructor)([\\/]|$)|^[/\\]|\x00/.test(
        d.name,
      ),
    );
    if (size === undefined) return d;
    check(
      Number.isSafeInteger(size) &&
        size >= 0 &&
        offset + size <= plain.byteLength,
    );
    const original = new File(
      [plain.slice(offset, offset + size)],
      d.name.split("/").pop()!,
      { type: "application/octet-stream" },
    );
    offset += size;
    return { ...d, file: original };
  });
  check(offset === plain.byteLength);
  return {
    rev: 0,
    name: data.name,
    codes: data.codes,
    sleep: data.sleep,
    wake: data.wake,
    versions: data.versions,
    events: data.events,
    projects: entries(data.projects),
    contacts: entries(data.contacts),
    docs,
  };
}
export default function Backup() {
  const [password, secret] = useState(""),
    [again, repeat] = useState(""),
    [status, say] = useState(""),
    [busy, lock] = useState(false);
  async function act(file?: File) {
    lock(true);
    say("Traitement sur cet appareil…");
    try {
      const current = await localData();
      if (file) {
        if (current.rev)
          throw Error(
            "Restauration réservée à un espace personnel neuf. Aucune donnée remplacée.",
          );
        const data = await unpack(file, password);
        if (
          !confirm(
            "Restaurer " +
              data.docs.length +
              " document(s), " +
              data.versions.length +
              " planning(s), " +
              data.events.length +
              " activité(s), " +
              data.projects.length +
              " projet(s) et " +
              data.contacts.length +
              " contact(s) ?",
          )
        ) {
          say("Restauration annulée.");
          return;
        }
        await localData(data);
        say("Données personnelles restaurées. Recharge la page.");
      } else {
        const result = await pack(current, password);
        fileOut(
          "applications-" + new Date().toISOString().slice(0, 10) + ".aos",
          result,
          "application/octet-stream",
        );
        say("Fichier préparé. Vérifie sa présence dans Fichiers.");
      }
      secret("");
      repeat("");
    } catch (e) {
      say(
        e instanceof Error && e.name === "Error"
          ? e.message
          : "Échec. Vérifie le mot de passe, le fichier et l’espace disponible.",
      );
    } finally {
      lock(false);
    }
  }
  return (
    <details className="personal backup">
      <summary>Sauvegarde des applications personnelles</summary>
      <p>
        Planning, activités, documents, projets et contacts · fichier chiffré,
        64 Mio maximum. Les fiches et objectifs se sauvegardent séparément en
        JSON. Missions et réglages exclus.
      </p>
      <p>
        Conserve le mot de passe séparément. Sans lui, aucune récupération.
        Restauration uniquement dans un espace personnel jamais modifié.
      </p>
      <fieldset disabled={busy}>
        <label>
          Mot de passe de sauvegarde (12 caractères minimum)
          <input
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => secret(e.target.value)}
          />
        </label>
        <label>
          Confirmer pour exporter
          <input
            type="password"
            autoComplete="new-password"
            value={again}
            onChange={(e) => repeat(e.target.value)}
          />
        </label>
        <button
          disabled={password.length < 12 || password !== again}
          onClick={() => act()}
        >
          Exporter les applications
        </button>
        <label>
          Restaurer un fichier .aos
          <input
            type="file"
            disabled={password.length < 12}
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) act(f);
            }}
          />
        </label>
      </fieldset>
      {status && <p role="status">{status}</p>}
    </details>
  );
}
