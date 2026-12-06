import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, loadEnv } from "vite";

const projectRoot = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, projectRoot, "BASE_PATH");
  const requestedBase = process.env.BASE_PATH ?? env.BASE_PATH ?? "/monster-atlas/";
  if (!requestedBase.startsWith("/") || requestedBase.startsWith("//") || /[?#\\]/.test(requestedBase)) {
    throw new Error("BASE_PATH must be an absolute URL path, such as /monster-atlas/ or /.");
  }
  const base = `${requestedBase.replace(/\/+$/, "")}/`;

  return {
    plugins: [react(), tailwindcss()],
    base,
    root: path.resolve(projectRoot, "client"),
    envDir: projectRoot,
    resolve: {
      alias: {
        "@": path.resolve(projectRoot, "client/src"),
      },
    },
    build: {
      outDir: path.resolve(projectRoot, "dist"),
      emptyOutDir: true,
    },
  };
});
