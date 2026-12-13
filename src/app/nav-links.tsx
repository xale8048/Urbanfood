import { auth, signOut } from "@/lib/auth";

export default async function NavLinks() {
  const session = await auth();

  return (
    <div className="nav-links">
      <a href="/#staende">Foodstaende</a>
      <a href="/anfrage">Catering anfragen</a>
      <a href="/dashboard">Dashboard</a>
      {session?.user && session.user.role !== "CUSTOMER" && <a href="/dashboard/kalender">Kalender</a>}
      {session?.user?.role === "ADMIN" && <a href="/dashboard/verwaltung">Verwaltung</a>}
      {session?.user ? (
        <form
          action={async () => {
            "use server";
            await signOut({ redirectTo: "/" });
          }}
          style={{ display: "inline" }}
        >
          <button type="submit" className="link-btn">
            Logout ({session.user.role})
          </button>
        </form>
      ) : (
        <a href="/login">Login</a>
      )}
    </div>
  );
}
