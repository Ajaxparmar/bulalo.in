import ActionForm from "@/app/components/ActionForm";
import Link from "next/link";
import { loginAction } from "@/app/login/actions";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;

  return (
    <main className="auth-page">
      <section className="auth-panel">
        <div>
          <p className="eyebrow">Account access</p>
          <h1>Login</h1>
        </div>

        {params.error ? <p className="form-error">{params.error}</p> : null}

        <ActionForm action={loginAction} className="stack-form">
          <label>
            Phone number or admin email
            <input
              name="identifier"
              type="text"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              required
              placeholder="9876543210 or admin@example.com"
            />
          </label>
          <label>
            Password
            <input name="password" type="password" autoComplete="current-password" required minLength={6} />
          </label>
          <button type="submit" className="primary-button">
            Login
          </button>
        </ActionForm>

        <p className="muted-link">
          New business owner? <Link href="/register">Register your shop</Link>
        </p>
      </section>
    </main>
  );
}
