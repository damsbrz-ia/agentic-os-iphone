import type { Shift } from "./schedule";
export type Entry = {
  id: string;
  name: string;
  text: string;
  group: string;
  file?: File;
  goal?: string;
  done?: boolean;
};
export type Personal = {
  rev: number;
  name: string;
  codes: string;
  versions: { at: string; rows: Shift[] }[];
  events: Shift[];
  docs: Entry[];
  projects: Entry[];
  contacts: Entry[];
  wake: number;
  sleep: number;
};
const initial: Personal = {
  rev: 0,
  name: "",
  codes: "O 07:00-16:30\nS 12:00-21:00\nC 16:00-01:30",
  versions: [],
  events: [],
  docs: [],
  projects: [],
  contacts: [],
  wake: 90,
  sleep: 7,
};
// WebKit can reject File objects in private IndexedDB. Convert before the transaction.
type SavedDoc = Omit<Entry, "file"> & {
  file?: File | { bytes: ArrayBuffer; name: string; type: string };
};
async function persist({ file, ...doc }: Entry): Promise<SavedDoc> {
  if (!file) return doc;
  return {
    ...doc,
    file: { bytes: await file.arrayBuffer(), name: file.name, type: file.type },
  };
}
function hydrate({ file, ...doc }: SavedDoc): Entry {
  if (!file || file instanceof File) return { ...doc, file };
  return {
    ...doc,
    file: new File([file.bytes], file.name, { type: file.type }),
  };
}
export function localData(data?: Personal): Promise<Personal>;
export function localData(data: "shifts"): Promise<Shift[]>;
export async function localData(
  data?: Personal | "shifts",
): Promise<Personal | Shift[]> {
  const docs =
    data && data !== "shifts"
      ? await Promise.all(data.docs.map(persist))
      : undefined;
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("agentic-private", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("local");
    req.onerror = () => reject(Error("Stockage local inaccessible."));
    req.onsuccess = () => {
      const db = req.result;
      const tx = db.transaction(
        "local",
        data && data !== "shifts" ? "readwrite" : "readonly",
      );
      const store = tx.objectStore("local");
      const read = store.get(data === "shifts" ? "shifts" : "state");
      let value: Personal;
      read.onsuccess = () => {
        if (data === "shifts") return;
        value = read.result ?? initial;
        if (!data && read.result)
          value = { ...value, docs: value.docs.map(hydrate) };
        if (data) {
          if (data.rev !== value.rev) {
            reject(
              Error("Données modifiées ailleurs. Recharge avant de continuer."),
            );
            tx.abort();
            return;
          }
          value = { ...data, rev: data.rev + 1 };
          store.put({ ...value, docs }, "state");
          store.put(value.versions[0]?.rows || [], "shifts");
        }
      };
      tx.onabort = () => {
        db.close();
        reject(Error("Échec du stockage. Vérifie l’espace disponible."));
      };
      tx.oncomplete = () => {
        db.close();
        resolve(data === "shifts" ? (read.result ?? []) : value);
      };
    };
  });
}
