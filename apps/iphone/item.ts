export type Item = {
  id: string;
  note: boolean;
  text: string;
  done: boolean;
  date: string;
  kind?: number;
  body?: string;
  priority?: string;
  due?: string;
  goal?: string;
  goalId?: string;
  category?: string;
  status?: string;
  tags?: string;
  enabled?: boolean;
  source?: string;
  meta?: string;
  history?: string[];
};
export const kind = (i: Item) => i.kind ?? (i.note ? 2 : 1);
export function fresh(k: number, text = ""): Item {
  return {
    id: crypto.randomUUID(),
    date: new Date().toISOString(),
    text,
    note: k === 2,
    kind: k,
    done: false,
  };
}
export const fold = (s: string) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
