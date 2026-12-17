import { NextResponse } from 'next/server'
import { getActor } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { createRequestSchema } from '@/lib/validation'

export async function GET() {
  try {
    const client = await createClient()
    const actor = await getActor(client)
    if (!actor) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })

    const query = client.from('requests').select('*').order('created_at', { ascending: false })
    const { data, error } = actor.role === 'Creator'
      ? await query.eq('created_by', actor.user.id)
      : await query.eq('status', 'submitted')

    if (error) return NextResponse.json({ error: 'Unable to load requests' }, { status: 500 })
    return NextResponse.json({ requests: data })
  } catch {
    return NextResponse.json({ error: 'Unable to load requests' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const client = await createClient()
    const actor = await getActor(client)
    if (!actor) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    if (actor.role !== 'Creator') {
      return NextResponse.json({ error: 'Only Creators can create requests' }, { status: 403 })
    }

    const parsed = createRequestSchema.safeParse(await request.json().catch(() => null))
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid request data', details: parsed.error.flatten() }, { status: 400 })
    }

    const { data, error } = await client
      .from('requests')
      .insert({ ...parsed.data, created_by: actor.user.id, status: 'draft' })
      .select('*')
      .single()

    if (error) return NextResponse.json({ error: 'Unable to create request' }, { status: 500 })
    return NextResponse.json({ request: data }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Unable to create request' }, { status: 500 })
  }
}
