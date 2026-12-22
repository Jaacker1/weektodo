import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const versionFilePath = fileURLToPath(new URL("./src/version.json", import.meta.url));

const PROD_CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "connect-src 'self' https://app.weektodo.me https://weektodo.me https://support.weektodo.me https://*.sentry.io",
  "media-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join("; ");

const DEV_CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-eval' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "connect-src 'self' https://app.weektodo.me https://weektodo.me https://support.weektodo.me https://*.sentry.io ws://localhost:* ws://127.0.0.1:* http://localhost:* http://127.0.0.1:*",
  "media-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join("; ");

export const sharedDefine = {
  __VUE_I18N_FULL_INSTALL__: "true",
  __VUE_I18N_LEGACY_API__: "false",
  __INTLIFY_PROD_DEVTOOLS__: "false",
};

export const vendorChunkGroups = [
  {
    name: "vue-vendor",
    test: /node_modules[\\/](@vue|vue|vuex|vue-i18n|@intlify|vue3-datepicker)[\\/]/,
    priority: 30,
  },
  {
    name: "ui-vendor",
    test: /node_modules[\\/](bootstrap|bootstrap-icons|@popperjs)[\\/]/,
    priority: 20,
  },
  {
    name: "sentry-vendor",
    test: /node_modules[\\/]@sentry[\\/]/,
    priority: 20,
  },
  {
    name: "vendor",
    test: /node_modules[\\/]/,
    priority: 10,
  },
];

export function versionFilePlugin() {
  return {
    name: "weektodo-version-file",
    generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: "version.json",
        source: readFileSync(versionFilePath, "utf-8"),
      });
    },
  };
}

export function cspPlugin() {
  return {
    name: "weektodo-html-csp",
    transformIndexHtml: {
      order: "pre",
      handler(html, ctx) {
        const csp = ctx.server ? DEV_CSP : PROD_CSP;
        return html.replace(
          "<!-- CSP -->",
          `<meta http-equiv="Content-Security-Policy" content="${csp}" />`
        );
      },
    },
  };
}
