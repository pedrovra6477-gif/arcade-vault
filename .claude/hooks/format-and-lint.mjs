// Hook PostToolUse (Write): formatea con Prettier y pasa ESLint.
// Solo avisa de errores de ESLint (systemMessage); nunca bloquea.
import { spawnSync } from "node:child_process";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";

const input = JSON.parse(readFileSync(0, "utf8") || "{}");
const file = input?.tool_input?.file_path;
if (!file || !existsSync(file)) process.exit(0);

const root = path.resolve(process.env.CLAUDE_PROJECT_DIR || process.cwd());
const abs = path.resolve(file);
const rel = path.relative(root, abs);

// Fuera del proyecto o en rutas ignoradas: no hacer nada.
if (rel.startsWith("..") || path.isAbsolute(rel)) process.exit(0);
const ignored = [".next", "out", "build", "node_modules", "references", ".git"];
if (ignored.includes(rel.split(path.sep)[0])) process.exit(0);

const run = (args) =>
  spawnSync("npx", args, { cwd: root, encoding: "utf8", shell: true });

const messages = [];

const prettier = run(["prettier", "--write", "--ignore-unknown", `"${abs}"`]);
if (prettier.status !== 0) {
  messages.push(
    `Prettier falló en ${rel}:\n${(prettier.stderr || prettier.stdout).trim()}`,
  );
}

if (/\.(js|jsx|ts|tsx|mjs|cjs)$/.test(abs)) {
  const eslint = run(["eslint", "--fix", `"${abs}"`]);
  if (eslint.status !== 0) {
    messages.push(
      `ESLint encontró errores en ${rel}:\n${(eslint.stdout || eslint.stderr).trim()}`,
    );
  }
}

if (messages.length) {
  console.log(JSON.stringify({ systemMessage: messages.join("\n\n") }));
}
process.exit(0);
