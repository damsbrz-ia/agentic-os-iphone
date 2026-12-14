export default {
  use: {
    baseURL: "http://127.0.0.1:4173",
    viewport: { width: 393, height: 852 },
    launchOptions: process.env.CHROMIUM
      ? {
          executablePath: process.env.CHROMIUM,
          args: process.env.SOFTWARE_GL
            ? [
                "--use-gl=angle",
                "--use-angle=swiftshader",
                "--enable-unsafe-swiftshader",
              ]
            : [],
        }
      : {},
  },
  webServer: {
    command: process.env.TEST_WORKER
      ? "npm run preview:worker -- --ip 127.0.0.1 --port 4173"
      : "npx vite preview --host 127.0.0.1",
    port: 4173,
  },
};
