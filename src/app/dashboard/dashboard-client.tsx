'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import type { RequestAction, RequestRow, UserRole } from '@/types/database'
import { createClient } from '@/lib/supabase/client'

const actions: Record<RequestRow['status'], RequestAction[]> = {
  draft: ['submit', 'cancel'],
  submitted: ['cancel', 'approve', 'reject'],
  approved: [],
  rejected: [],
  cancelled: [],
}

const labels: Record<RequestAction, string> = {
  submit: 'Submit for review',
  approve: 'Approve',
  reject: 'Reject',
  cancel: 'Cancel',
}

export function DashboardClient({
  initialRequests,
  role,
  fullName,
}: {
  initialRequests: RequestRow[]
  role: UserRole
  fullName: string
}) {
  const router = useRouter()
  const [requests, setRequests] = useState(initialRequests)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  async function createRequest(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setMessage('')
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    try {
      const response = await fetch('/api/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: form.get('title'), description: form.get('description') }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error)
      setRequests((current) => [result.request, ...current])
      formElement.reset()
      setMessage('Draft saved.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to save draft.')
    } finally {
      setBusy(false)
    }
  }

  async function transition(id: string, action: RequestAction) {
    setMessage('')
    try {
      const response = await fetch(`/api/requests/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error)
      setRequests((current) => role === 'Reviewer'
        ? current.filter((request) => request.id !== id)
        : current.map((request) => request.id === id ? result.request : request))
      setMessage(`Request ${labels[action].toLowerCase()}.`)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to update request.')
    }
  }

  async function signOut() {
    await createClient().auth.signOut()
    router.replace('/login')
    router.refresh()
  }

  return (
    <main className="page-shell">
      <header className="topbar">
        <div><p className="eyebrow">Approve Desk</p><h1>Request dashboard</h1></div>
        <div className="user-area"><span>{fullName} · {role}</span><button className="secondary" onClick={signOut}>Sign out</button></div>
      </header>
      {message && <p className="notice" role="status">{message}</p>}
      {role === 'Creator' && (
        <section className="card create-card">
          <h2>New request</h2>
          <form className="form-stack" onSubmit={createRequest}>
            <label>Title<input name="title" maxLength={120} required /></label>
            <label>Description<textarea name="description" rows={4} maxLength={5000} /></label>
            <button disabled={busy}>{busy ? 'Saving…' : 'Save as draft'}</button>
          </form>
        </section>
      )}
      <section className="request-section">
        <h2>{role === 'Reviewer' ? 'Submitted for review' : 'Your requests'}</h2>
        {requests.length === 0 ? <p className="muted">No requests to display.</p> : (
          <div className="request-list">
            {requests.map((request) => (
              <article className="card request-card" key={request.id}>
                <div className="request-heading">
                  <div><h3>{request.title}</h3><p className="muted">{new Date(request.created_at).toLocaleString()}</p></div>
                  <span className={`status status-${request.status}`}>{request.status}</span>
                </div>
                {request.description && <p className="description">{request.description}</p>}
                <div className="actions">
                  {actions[request.status]
                    .filter((action) => role === 'Reviewer' ? ['approve', 'reject'].includes(action) : ['submit', 'cancel'].includes(action))
                    .map((action) => (
                      <button
                        key={action}
                        className={action === 'reject' || action === 'cancel' ? 'secondary' : ''}
                        onClick={() => transition(request.id, action)}
                      >
                        {labels[action]}
                      </button>
                    ))}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  )
}
