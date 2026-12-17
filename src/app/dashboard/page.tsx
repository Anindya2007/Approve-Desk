import { redirect } from 'next/navigation'
import { getActor } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { DashboardClient } from './dashboard-client'

export default async function DashboardPage() {
  const client = await createClient()
  const actor = await getActor(client)
  if (!actor) redirect('/login')

  const query = client.from('requests').select('*').order('created_at', { ascending: false })
  const { data: requests, error } = actor.role === 'Creator'
    ? await query.eq('created_by', actor.user.id)
    : await query.eq('status', 'submitted')

  if (error) throw new Error('Unable to load requests')

  return <DashboardClient initialRequests={requests ?? []} role={actor.role} fullName={actor.fullName} />
}
