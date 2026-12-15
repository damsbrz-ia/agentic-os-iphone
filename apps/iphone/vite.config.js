import { defineConfig } from "vite";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
export default defineConfig({
  plugins: [
    {
      name: "offline",
      apply: "build",
      enforce: "post",
      generateBundle(_, bundle) {
        const local = {
          "ocr/worker.js": "tesseract.js/dist/worker.min.js",
          "ocr/core.wasm.js": "tesseract.js-core/tesseract-core-lstm.wasm.js",
          "ocr/fra.traineddata.gz":
            "@tesseract.js-data/fra/4.0.0_best_int/fra.traineddata.gz",
          "pdf.worker.mjs": "pdfjs-dist/legacy/build/pdf.worker.min.mjs",
        };
        const digest = createHash("sha256");
        for (const [fileName, path] of Object.entries(local)) {
          const source = readFileSync("node_modules/" + path);
          digest.update(source);
          this.emitFile({ type: "asset", fileName, source });
        }
        const files = [
          ...Object.keys(local).map((k) => "/" + k),
          "/",
          "/manifest.webmanifest",
          "/180.png",
          "/192.png",
          "/512.png",
          ...Object.keys(bundle)
            .filter((x) => x.startsWith("assets/"))
            .map((x) => "/" + x),
        ];
        const worker = readFileSync("worker.js", "utf8");
        const version = createHash("sha256")
          .update(
            digest.digest("hex") +
              worker +
              JSON.stringify(files) +
              bundle["index.html"].source,
          )
          .digest("hex");
        this.emitFile({
          type: "asset",
          fileName: "sw.js",
          source:
            'const cacheName="agentic-' +
            version +
            '", files=' +
            JSON.stringify(files) +
            ";\n" +
            worker,
        });
      },
    },
  ],
});
