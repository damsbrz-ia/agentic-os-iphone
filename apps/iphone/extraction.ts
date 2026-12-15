import { unzipSync, zipSync, strFromU8, strToU8 } from "fflate";
export function fileOut(name: string, content: BlobPart, type = "text/plain") {
  const a = document.createElement("a");
  a.download = name;
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
type Cell = { x: number; y: number; h: number; text: string };
function lines(cells: Cell[]) {
  const rows: Cell[][] = [];
  for (const c of cells
    .filter((a) => a.text.trim())
    .sort((a, b) => a.y - b.y)) {
    const row = rows.at(-1);
    if (
      row &&
      Math.abs(c.y - row[0].y) < Math.max(1, Math.min(c.h, row[0].h) * 0.6)
    )
      row.push(c);
    else rows.push([c]);
  }
  return rows
    .map((row) =>
      row
        .sort((a, b) => a.x - b.x)
        .map((c) => c.text.trim())
        .join(" "),
    )
    .join("\n");
}
async function scan(canvas: HTMLCanvasElement) {
  const { createWorker, OEM, PSM } = await import("tesseract.js");
  const base = location.origin + "/ocr";
  const worker = await createWorker("fra", OEM.LSTM_ONLY, {
    workerPath: base + "/worker.js",
    workerBlobURL: false,
    corePath: base + "/core.wasm.js",
    langPath: base,
    cacheMethod: "none",
  });
  try {
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_BLOCK });
    const { data } = await worker.recognize(
      canvas,
      {},
      { text: true, blocks: true },
    );
    const cells: Cell[] = [];
    for (const b of data.blocks || [])
      for (const p of b.paragraphs)
        for (const l of p.lines)
          for (const w of l.words) {
            const { x0, y0, y1 } = w.bbox;
            cells.push({ x: x0, y: (y0 + y1) / 2, h: y1 - y0, text: w.text });
          }
    return lines(cells) || data.text;
  } finally {
    await worker.terminate();
  }
}
function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = Math.floor(w);
  c.height = Math.floor(h);
  return c;
}
export function archive(buf: Uint8Array) {
  let bytes = 0,
    count = 0;
  return unzipSync(buf, {
    filter: (e) => {
      if (
        ++count > 300 ||
        e.originalSize > 8000000 ||
        (bytes += e.originalSize) > 16000000 ||
        e.name.length > 240 ||
        /(^|[\\/])(\.\.|__proto__|constructor)([\\/]|$)|^[/\\]|\x00/.test(
          e.name,
        )
      )
        throw Error("Archive excessive ou chemin interdit.");
      return /\.(md|txt|xml|png|jpe?g|pdf|webp)$/i.test(e.name);
    },
  });
}
export function vault(files: { name: string; data: Uint8Array }[]) {
  const entries: Record<string, Uint8Array> = Object.create(null);
  for (const f of files) {
    if (entries[f.name]) throw Error("Nom en double dans le coffre.");
    entries[f.name] = f.data;
  }
  return zipSync(entries, { level: 1 }) as Uint8Array<ArrayBuffer>;
}
export const bytesOf = (s: string) => strToU8(s);
function office(entries: Record<string, Uint8Array>) {
  function xml(k: string) {
    const s = strFromU8(entries[k]);
    if (/<!DOCTYPE|<!ENTITY/i.test(s)) throw Error("XML non accepté.");
    return new DOMParser().parseFromString(s, "application/xml");
  }
  const nodes = (d: Document | Element, n: string) =>
    Array.from(d.getElementsByTagNameNS("*", n));
  if (entries["word/document.xml"])
    return nodes(xml("word/document.xml"), "p")
      .map((p) => p.textContent)
      .join("\n");
  const strings = entries["xl/sharedStrings.xml"]
    ? nodes(xml("xl/sharedStrings.xml"), "si").map((e) => e.textContent)
    : [];
  return Object.keys(entries)
    .filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/.test(k))
    .map((k) =>
      nodes(xml(k), "row")
        .map((row) =>
          nodes(row, "c")
            .map((c) => {
              const val =
                nodes(c, "v")[0]?.textContent ||
                nodes(c, "t")[0]?.textContent ||
                "";
              return c.getAttribute("t") === "s" ? strings[+val] : val;
            })
            .join("\t"),
        )
        .join("\n"),
    )
    .join("\n");
}
export async function extract(
  file: File,
  status: (s: string) => void,
  force = false,
) {
  if (file.size > 16000000) throw Error("Limite de 16 Mo par fichier.");
  const ext = file.name.toLowerCase().split(".").pop()!;
  if (["txt", "json", "md", "csv"].includes(ext)) return file.text();
  if (["docx", "xlsx", "zip"].includes(ext)) {
    const files = archive(new Uint8Array(await file.arrayBuffer()));
    return ext === "zip" ? Object.keys(files).join("\n") : office(files);
  }
  if (["jpg", "jpeg", "png", "webp", "heic"].includes(ext)) {
    status("Lecture optique locale…");
    const img = await createImageBitmap(file);
    try {
      const scale = Math.min(2, 2400 / Math.max(img.width, img.height));
      const c = canvas(img.width * scale, img.height * scale);
      const ctx = c.getContext("2d")!;
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0, c.width, c.height);
      return await scan(c);
    } finally {
      img.close();
    }
  }
  if (ext !== "pdf") throw Error("Format non pris en charge.");
  const pdf = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdf.GlobalWorkerOptions.workerSrc = "/pdf.worker.mjs";
  const task = pdf.getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
    useSystemFonts: true,
    maxImageSize: 16000000,
    useWasm: false,
  });
  try {
    const doc = await task.promise;
    if (doc.numPages > 30)
      throw Error("Limite de 30 pages. Isole les pages utiles.");
    const sections: string[] = [];
    let scans = 0;
    for (let k = 1; k <= doc.numPages; k++) {
      status("Page " + k + " / " + doc.numPages);
      const page = await doc.getPage(k);
      const text = await page.getTextContent();
      const cells: Cell[] = [];
      for (const t of text.items)
        if ("str" in t)
          cells.push({
            x: t.transform[4],
            y: -t.transform[5],
            h: Math.abs(t.height),
            text: t.str,
          });
      let result = lines(cells);
      if (force || result.trim().length < 5) {
        if (++scans > 5) throw Error("Isole cinq pages scannées au maximum.");
        status("Lecture optique de la page " + k);
        const v = page.getViewport({ scale: 1 }),
          viewport = page.getViewport({
            scale: Math.min(3, 2400 / Math.max(v.width, v.height)),
          });
        const c = canvas(viewport.width, viewport.height);
        await page.render({ canvas: c, viewport }).promise;
        result = await scan(c);
      }
      sections.push(result);
      page.cleanup();
    }
    return sections.join("\n\n");
  } finally {
    await task.destroy();
  }
}
