// Startet eine eingebettete PostgreSQL-Instanz (fuer PCs/Codespaces/Sandboxes,
// wo kein Docker noetig ist). Laeuft als Hintergrundprozess.
// Wiederholbar: bestehende Datenbank wird erkannt und nur gestartet.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import EmbeddedPostgres from "embedded-postgres";

// Postgres-Binaires duerfen nicht als root laufen -> eigenen Systemnutzer
// anlegen (nur relevant in root-Umgebungen wie Sandbox/Container).
const isRoot = typeof process.getuid === "function" && process.getuid() === 0;

// os.tmpdir(): unter Linux/macOS /tmp, unter Windows das Temp-Verzeichnis
const DATA_DIR = path.join(os.tmpdir(), "urbanfood-pgdata");

const pg = new EmbeddedPostgres({
  databaseDir: DATA_DIR,
  user: "urbanfood",
  password: "urbanfood",
  port: 5432,
  persistent: true,
  ...(isRoot ? { createPostgresUser: true } : {}),
});

// initialise() laeuft initdb immer aus -> nur bei frischer Datenbank aufrufen
if (!fs.existsSync(path.join(DATA_DIR, "PG_VERSION"))) {
  await pg.initialise();
}
await pg.start();
console.log("POSTGRES_BEREIT");
setInterval(() => {}, 60000);
