import { z } from 'zod'

export const createRequestSchema = z.object({
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().max(5000).default(''),
})

export const transitionSchema = z.object({
  id: z.uuid(),
  action: z.enum(['submit', 'approve', 'reject', 'cancel']),
})
