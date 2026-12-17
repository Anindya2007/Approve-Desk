import Link from 'next/link'
import { LoginForm } from './login-form'

export default function LoginPage() {
  return (
    <main className="auth-page">
      <section className="auth-content">
        <p className="eyebrow">Approve Desk</p>
        <h1>Sign in to your workspace</h1>
        <p className="muted">Use the account and role provisioned by your administrator.</p>
        <LoginForm />
        <p className="muted"><Link href="/">Back to home</Link></p>
      </section>
    </main>
  )
}
