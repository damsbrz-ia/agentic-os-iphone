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
        const files = [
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
          .update(worker + JSON.stringify(files) + bundle["index.html"].source)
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
