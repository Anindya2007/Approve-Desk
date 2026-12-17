import { NextResponse } from 'next/server'
import { canTransition } from '@/lib/workflow.mjs'
import { getActor } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { transitionSchema } from '@/lib/validation'

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const client = await createClient()
    const actor = await getActor(client)
    if (!actor) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })

    const { id } = await params
    const parsed = transitionSchema.safeParse({ ...await request.json().catch(() => null), id })
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
    }

    const { data: current, error: lookupError } = await client
      .from('requests')
      .select('status')
      .eq('id', id)
      .maybeSingle()

    if (lookupError || !current) {
      return NextResponse.json({ error: 'Request not found' }, { status: 404 })
    }

    if (!canTransition(actor.role, current.status, parsed.data.action)) {
      const expectedRole = ['approve', 'reject'].includes(parsed.data.action) ? 'Reviewer' : 'Creator'
      const status = actor.role === expectedRole ? 409 : 403
      return NextResponse.json({ error: 'This action is not permitted' }, { status })
    }

    const { data, error } = await client.rpc('transition_request', {
      p_request_id: id,
      p_action: parsed.data.action,
    })

    if (error || !data) {
      return NextResponse.json({ error: 'Request could not be transitioned' }, { status: 409 })
    }

    return NextResponse.json({ request: data })
  } catch {
    return NextResponse.json({ error: 'Unable to update request' }, { status: 500 })
  }
}
