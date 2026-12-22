import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import VueI18nPlugin from "@intlify/unplugin-vue-i18n/vite";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { cspPlugin, sharedDefine, vendorChunkGroups, versionFilePlugin } from "./vite.shared.mjs";

const root = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  base: "./",
  plugins: [
    vue(),
    VueI18nPlugin({
      include: [resolve(root, "src/assets/languages/*.json")],
    }),
    cspPlugin(),
    versionFilePlugin(),
  ],
  define: sharedDefine,
  envPrefix: ["VITE_", "VUE_APP_"],
  resolve: {
    extensions: [".mjs", ".js", ".json", ".vue"],
    alias: {
      "@": resolve(root, "src"),
    },
  },
  server: {
    host: true,
    port: 8080,
  },
  preview: {
    host: true,
    port: 8080,
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: vendorChunkGroups,
        },
      },
    },
  },
});
