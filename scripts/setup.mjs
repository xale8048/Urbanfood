// URBANFOOD-Einrichtung mit einem Befehl: npm run setup
// Funktioniert auf Windows, macOS und Linux/Codespaces:
// 1) .env anlegen (mit frischem AUTH_SECRET)
// 2) Abhaengigkeiten installieren
// 3) eingebettete PostgreSQL starten (kein Docker noetig)
// 4) Schema anlegen + Seed-Daten laden
// Anschliessend die App starten mit: npm run dev
import { spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const root = process.cwd();
const isWindows = process.platform === "win32";

function run(cmd, args) {
  console.log(`==> ${cmd} ${args.join(" ")}`);
  const r = spawnSync(cmd, args, { stdio: "inherit", shell: isWindows });
  if (r.status !== 0) {
    console.error(`FEHLER bei: ${cmd} ${args.join(" ")}`);
    process.exit(r.status ?? 1);
  }
}

// 1) .env anlegen
const envPath = path.join(root, ".env");
if (!fs.existsSync(envPath)) {
  fs.copyFileSync(path.join(root, ".env.example"), envPath);
  const secret = randomBytes(32).toString("base64");
  fs.appendFileSync(envPath, `\nAUTH_SECRET="${secret}"\n`);
  console.log("==> .env erstellt (frisches AUTH_SECRET generiert)");
} else {
  console.log("==> .env vorhanden, wird uebernommen");
}

// 2) Abhaengigkeiten
run("npm", ["install"]);

// 3) PostgreSQL im Hintergrund starten
const logPath = path.join(os.tmpdir(), "urbanfood-pg.log");
const logFd = fs.openSync(logPath, "w");
const child = spawn(process.execPath, [path.join(root, "scripts", "start-db.mjs")], {
  detached: true,
  stdio: ["ignore", logFd, logFd],
});
child.unref();
fs.closeSync(logFd);
console.log(`==> PostgreSQL wird gestartet (Log: ${logPath})`);

// 4) Warten, bis die Datenbank bereit ist
const deadline = Date.now() + 120000;
let ready = false;
while (Date.now() < deadline) {
  if (fs.existsSync(logPath) && fs.readFileSync(logPath, "utf8").includes("POSTGRES_BEREIT")) {
    ready = true;
    break;
  }
  await new Promise((r) => setTimeout(r, 2000));
}
if (!ready) {
  console.error("PostgreSQL-Start fehlgeschlagen. Log:");
  console.error(fs.existsSync(logPath) ? fs.readFileSync(logPath, "utf8") : "(kein Log gefunden)");
  process.exit(1);
}

// 5) Schema anlegen + Seed-Daten laden
run("npx", ["prisma", "db", "push"]);
run("npm", ["run", "db:seed"]);

console.log("");
console.log("FERTIG! Starte die App mit:  npm run dev");
console.log("Dann im Browser oeffnen:      http://localhost:3000");
console.log("Login (nur Entwicklung!):     jimmy@urbanfood.ch / admin123");
