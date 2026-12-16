# Security Specification (Phase 0)

## 1. Data Invariants
1. A `/players/{playerId}` profile can only be created or updated by its authenticated Google owner (`request.auth.uid == playerId`, `email_verified == true`), with `ownerUid == request.auth.uid` immutable after creation.
2. PII (`email`, `displayName`, `photoUrl`, `cookieConsentAccepted`) is isolated in `/players/{playerId}/private/account` and requires both `request.auth.uid == playerId` and parent `/players/{playerId}` ownership (`exists` + `get`).
3. Unit instances in `/players/{playerId}/units/{instanceId}` can only be read, created, updated, or deleted when the caller owns the parent `/players/{playerId}` document and `ownerUid == request.auth.uid`.
4. All timestamps (`createdAt`, `updatedAt`, `cookieConsentAt`, `lastLoginAt`) must equal `request.time` at write time; `createdAt` and `ownerUid` are immutable.
5. No client may read or list another user's `/players`, `/private`, or `/units` documents, nor write to `/admins`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated read**: `get(/players/user_1)` with `auth = null`.
2. **Cross-user profile read**: `get(/players/victim_uid)` signed in as `attacker_uid`.
3. **Blanket collection list**: `list(/players)` without `ownerUid == request.auth.uid` scope.
4. **Identity spoofing on create**: `create(/players/attacker_uid)` with `ownerUid: "victim_uid"`.
5. **Unverified email write**: `create(/players/user_1)` with `email_verified: false`.
6. **Ghost / Shadow field injection**: `create(/players/user_1)` with extra key `isAdmin: true`.
7. **Immutable field mutation**: `update(/players/user_1)` attempting to change `ownerUid` or `createdAt`.
8. **Client-forged timestamp**: `update(/players/user_1)` with `updatedAt` != `request.time`.
9. **Oversized ID poisoning**: `create(/players/<200-char-id>)` or invalid characters in `playerId` / `instanceId`.
10. **PII cross-user access**: `get(/players/victim_uid/private/account)` by `attacker_uid`.
11. **Unbounded array overflow**: `update(/players/user_1)` with `equippedUnits` length 6 (`> 5`).
12. **Self-promotion to admin**: `create(/admins/attacker_uid)` with `{ uid: "attacker_uid", role: "SUPER_ADMIN" }`.
