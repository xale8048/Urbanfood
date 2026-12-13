// Startet eine eingebettete PostgreSQL-16-Instanz (fuer Codespaces,
// wo kein Docker noetig ist). Laeuft als Hintergrundprozess.
import EmbeddedPostgres from "embedded-postgres";

const pg = new EmbeddedPostgres({
  databaseDir: "/tmp/pgdata",
  user: "urbanfood",
  password: "urbanfood",
  port: 5432,
  persistent: true,
});

await pg.initialise();
await pg.start();
console.log("POSTGRES_BEREIT");
setInterval(() => {}, 60000);
