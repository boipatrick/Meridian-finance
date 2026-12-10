# Meridian Firestore Security Specification

## 1. Data Invariants
1. Every document under `/users/{userId}` and its subcollections is strictly isolated to `request.auth.uid == userId` with `request.auth.token.email_verified == true`.
2. Every subcollection document requires `uid == userId`, a valid alphanumeric/dash/underscore ID (`<= 128` chars), and an existing parent `/users/{userId}` document on mutation.
3. No document allows unvalidated shadow fields (`keys().hasOnly(...)` on create and `diff(existing()).affectedKeys().hasOnly(...)` on update).
4. Immutable ownership (`uid`) and server-verified timestamps (`request.time`) cannot be forged by clients.
5. Activity logs are append-only (`allow update: if false;`) for audit integrity.

## 2. Dirty Dozen Payloads (Must Return PERMISSION_DENIED)
1. Unauthenticated read of `/users/patrick_uid/accounts/acc_mpesa`.
2. Unverified email user (`email_verified: false`) attempting write to `/users/patrick_uid/transactions/tx_1`.
3. Cross-user read (`auth.uid = 'other_uid'`) on `/users/patrick_uid/private/settings`.
4. Cross-user list query (`auth.uid = 'other_uid'`) on `/users/patrick_uid/transactions`.
5. Shadow field injection (`{ ..., isAdmin: true }`) when creating `/users/patrick_uid/accounts/acc_1`.
6. Owner spoofing (`uid: 'victim_uid'`) when creating `/users/attacker_uid/transactions/tx_1`.
7. Negative transaction amount (`amount: -500`) in `/users/patrick_uid/transactions/tx_1`.
8. Oversized ID (`id` > 128 chars or containing `/`) on `/users/patrick_uid/debts/{debtId}`.
9. Oversized string (`note` > 240 chars) in `/users/patrick_uid/transactions/tx_1`.
10. Client-forged `updatedAt` timestamp (not equal to `request.time`) on update.
11. Mutating `uid` or `createdAt` on `/users/patrick_uid`.
12. Mutating an existing `activityLogs` entry (`update`).
