// Startet eine eingebettete PostgreSQL-Instanz (fuer Codespaces/Sandboxes,
// wo kein Docker noetig ist). Laeuft als Hintergrundprozess.
import EmbeddedPostgres from "embedded-postgres";

// Postgres-Binaires duerfen nicht als root laufen -> eigenen Systemnutzer
// anlegen (nur relevant in root-Umgebungen wie diesem Sandbox/Container).
const isRoot = typeof process.getuid === "function" && process.getuid() === 0;

const pg = new EmbeddedPostgres({
  databaseDir: "/tmp/pgdata",
  user: "urbanfood",
  password: "urbanfood",
  port: 5432,
  persistent: true,
  ...(isRoot ? { createPostgresUser: true } : {}),
});

await pg.initialise();
await pg.start();
console.log("POSTGRES_BEREIT");
setInterval(() => {}, 60000);
