import { Suspense } from "react";
import LoginForm from "./login-form";

export default function LoginPage() {
  return (
    <>
      <h1>Login</h1>
      <Suspense>
        <LoginForm />
      </Suspense>
    </>
  );
}
