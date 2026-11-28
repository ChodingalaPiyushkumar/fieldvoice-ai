// Builds dist/fieldvoice-demo.html: the whole app in one file that opens by double-click, no server needed.
// Mock Mode works offline. Free Demo / Live API call Groq / OpenAI straight from the browser with the viewer's own key.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const tmp = path.join(root, ".standalone-tmp");
// --artifact: Claude artifact build (sandboxed: Mock Mode only, simulated voice notes).
const artifact = process.argv.includes("--artifact");
const entry = artifact ? "src/standalone/artifact.tsx" : "src/standalone/main.tsx";
const out = path.join(root, "dist", artifact ? "fieldvoice-artifact.html" : "fieldvoice-demo.html");
mkdirSync(tmp, { recursive: true });
mkdirSync(path.dirname(out), { recursive: true });

// 1) JS bundle (React + app), minified IIFE
const js = await esbuild.build({
  entryPoints: [path.join(root, entry)],
  bundle: true,
  minify: true,
  format: "iife",
  target: "es2020",
  jsx: "automatic",
  alias: { "@": path.join(root, "src") },
  define: { "process.env.NODE_ENV": '"production"' },
  logOverride: { "unsupported-directive": "silent" }, // "use client" is meaningless here
  write: false,
});
const jsText = js.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");

// 2) Tailwind CSS, scanning src/ for class names
const cssOut = path.join(tmp, "app.css");
execFileSync(
  path.join(root, "node_modules/.bin/tailwindcss"),
  ["-i", path.join(root, "src/app/globals.css"), "-o", cssOut, "--minify"],
  { cwd: root, stdio: "inherit" },
);
const css = readFileSync(cssOut, "utf8");
rmSync(tmp, { recursive: true, force: true });

// 3) One HTML file
const favicon =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#059669"/><text x="16" y="22" font-size="16" text-anchor="middle" fill="white" font-family="sans-serif" font-weight="bold">FV</text></svg>',
  );
const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>FieldVoice AI — WhatsApp voice notes to CRM</title>
<meta name="description" content="Voice-to-CRM assistant for Indian B2B field sales reps (standalone demo)." />
<link rel="icon" href="${favicon}" />
<style>${css}</style>
</head>
<body class="h-full antialiased">
<div id="root"></div>
<script>${jsText}</script>
</body>
</html>
`;
writeFileSync(out, html);
console.log(`Wrote ${path.relative(root, out)} (${(html.length / 1024).toFixed(0)} KB)`);
