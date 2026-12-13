// Startet eine eingebettete PostgreSQL-Instanz (fuer Codespaces/Sandboxes,
// wo kein Docker noetig ist). Laeuft als Hintergrundprozess.
// Wiederholbar: bestehende Datenbank wird erkannt und nur gestartet.
import fs from "node:fs";
import EmbeddedPostgres from "embedded-postgres";

// Postgres-Binaires duerfen nicht als root laufen -> eigenen Systemnutzer
// anlegen (nur relevant in root-Umgebungen wie diesem Sandbox/Container).
const isRoot = typeof process.getuid === "function" && process.getuid() === 0;

const DATA_DIR = "/tmp/pgdata";

const pg = new EmbeddedPostgres({
  databaseDir: DATA_DIR,
  user: "urbanfood",
  password: "urbanfood",
  port: 5432,
  persistent: true,
  ...(isRoot ? { createPostgresUser: true } : {}),
});

// initialise() laeuft initdb immer aus -> nur bei frischer Datenbank aufrufen
if (!fs.existsSync(`${DATA_DIR}/PG_VERSION`)) {
  await pg.initialise();
}
await pg.start();
console.log("POSTGRES_BEREIT");
setInterval(() => {}, 60000);
