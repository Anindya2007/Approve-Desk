const permittedTransitions = {
  Creator: {
    draft: ['submit', 'cancel'],
    submitted: ['cancel'],
  },
  Reviewer: {
    submitted: ['approve', 'reject'],
  },
}

/**
 * @param {'Creator' | 'Reviewer'} role
 * @param {'draft' | 'submitted' | 'approved' | 'rejected' | 'cancelled'} status
 * @param {'submit' | 'approve' | 'reject' | 'cancel'} action
 */
export function canTransition(role, status, action) {
  return permittedTransitions[role]?.[status]?.includes(action) ?? false
}
