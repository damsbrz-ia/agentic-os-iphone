import { blank, type Board, refresh } from "./orchestration";
export function transaction(
  expected?: number,
  change?: (b: Board) => void,
): Promise<Board> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("agentic-missions", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("boards");
    req.onerror = () => reject(Error("Stockage local indisponible."));
    req.onsuccess = () => {
      const db = req.result;
      const tx = db.transaction("boards", change ? "readwrite" : "readonly");
      const store = tx.objectStore("boards");
      const read = store.get("owner");
      let b: Board;
      tx.oncomplete = () => {
        db.close();
        resolve(b);
      };
      tx.onabort = () => {
        db.close();
        reject(Error("Écriture impossible. Vérifie le stockage."));
      };
      read.onsuccess = () => {
        b = read.result ?? blank();
        if (change)
          try {
            if (expected !== b.revision)
              throw Error(
                "Modifications dans un autre onglet. Actualise la page.",
              );
            change(b);
            refresh(b);
            b.revision++;
            store.put(b, "owner");
          } catch (e) {
            reject(e);
            tx.abort();
          }
      };
    };
  });
}
