import { defineConfig, externalizeDepsPlugin } from "electron-vite";
import vue from "@vitejs/plugin-vue";
import VueI18nPlugin from "@intlify/unplugin-vue-i18n/vite";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { cspPlugin, sharedDefine, vendorChunkGroups, versionFilePlugin } from "./vite.shared.mjs";

const root = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  main: {
    plugins: [externalizeDepsPlugin()],
    build: {
      rollupOptions: {
        input: {
          index: resolve(root, "src/background.js"),
        },
      },
    },
  },
  preload: {
    plugins: [externalizeDepsPlugin()],
    build: {
      rollupOptions: {
        input: {
          index: resolve(root, "src/preload.js"),
        },
      },
    },
  },
  renderer: {
    root,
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
    build: {
      outDir: resolve(root, "out/renderer"),
      emptyOutDir: true,
      minify: true,
      rolldownOptions: {
        input: resolve(root, "index.html"),
        output: {
          codeSplitting: {
            groups: vendorChunkGroups,
          },
        },
      },
    },
  },
});
