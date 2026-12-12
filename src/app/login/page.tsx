import { Suspense } from "react";
import LoginForm from "./login-form";

export default function LoginPage() {
  return (
    <>
      <h1>Login</h1>
      <Suspense fallback={<p>Login wird geladen ...</p>}>
        <LoginForm />
      </Suspense>
    </>
  );
}
