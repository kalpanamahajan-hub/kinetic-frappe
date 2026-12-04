import { defineConfig } from "vite";
import path from "path";
import react from "@vitejs/plugin-react";
import federation from "@originjs/vite-plugin-federation";

export default defineConfig({
  plugins: [
    react(),
    federation({
      name: "mfe_qr_pos",
      filename: "remoteEntry.js",
      exposes: {
        "./plugin": "./src/index.ts",
        "./QrPosApp": "./src/QrPosApp.tsx",
        "./QrPosCard": "./src/components/QrPosCard.tsx",
      },
      shared: {
        react: { singleton: true, requiredVersion: false },
        "react-dom": { singleton: true, requiredVersion: false },
      },
    }),
  ],
  define: {
    "process.env": {},
    process: {
      env: {},
    },
  },
  resolve: {
    alias: {
      "react-native-web": path.resolve(import.meta.dirname, "src/rnw-mock.ts"),
    },
  },
  build: {
    target: "esnext",
    minify: false,
    cssCodeSplit: false,
    lib: {
      entry: "./src/index.ts",
      formats: ["es"],
      fileName: () => "index.js",
    },
  },
  server: {
    port: 3005,
    host: "0.0.0.0",
    cors: true,
  },
});
