// Verification specification for Meridian Firestore security rules (Phase 0 TDD)
export const DIRTY_DOZEN_CASES = [
  { name: 'Unauthenticated account read', path: '/users/u1/accounts/a1', op: 'get', expect: 'PERMISSION_DENIED' },
  { name: 'Unverified email transaction write', path: '/users/u1/transactions/t1', op: 'create', expect: 'PERMISSION_DENIED' },
  { name: 'Cross-user private settings read', path: '/users/u1/private/settings', op: 'get', expect: 'PERMISSION_DENIED' },
  { name: 'Cross-user transaction list', path: '/users/u1/transactions', op: 'list', expect: 'PERMISSION_DENIED' },
  { name: 'Shadow field injection on account create', path: '/users/u1/accounts/a1', op: 'create', expect: 'PERMISSION_DENIED' },
  { name: 'Owner UID spoofing on transaction create', path: '/users/u1/transactions/t1', op: 'create', expect: 'PERMISSION_DENIED' },
  { name: 'Negative transaction amount', path: '/users/u1/transactions/t1', op: 'create', expect: 'PERMISSION_DENIED' },
  { name: 'Oversized/invalid document ID', path: '/users/u1/debts/bad$id', op: 'create', expect: 'PERMISSION_DENIED' },
  { name: 'Oversized transaction note', path: '/users/u1/transactions/t1', op: 'create', expect: 'PERMISSION_DENIED' },
  { name: 'Client-forged updatedAt timestamp', path: '/users/u1/goals/g1', op: 'update', expect: 'PERMISSION_DENIED' },
  { name: 'Mutating immutable uid on user profile', path: '/users/u1', op: 'update', expect: 'PERMISSION_DENIED' },
  { name: 'Mutating append-only activity log', path: '/users/u1/activityLogs/l1', op: 'update', expect: 'PERMISSION_DENIED' },
] as const;
