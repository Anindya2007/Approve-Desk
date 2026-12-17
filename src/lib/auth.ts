import type { SupabaseClient, User } from '@supabase/supabase-js'
import type { Database, UserRole } from '@/types/database'

export interface Actor {
  user: User
  role: UserRole
  fullName: string
}

export async function getActor(client: SupabaseClient<Database>): Promise<Actor | null> {
  const { data: { user }, error: authError } = await client.auth.getUser()
  if (authError || !user) return null

  const { data: profile, error } = await client
    .from('profiles')
    .select('role, full_name')
    .eq('id', user.id)
    .maybeSingle()

  if (error || !profile) return null

  return { user, role: profile.role, fullName: profile.full_name }
}
