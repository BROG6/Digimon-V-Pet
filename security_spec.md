# Security Specification & Red-Team Payloads

## 1. Data Invariants
1. **Owner-Only Profile & PII Isolation**: A `UserProfile` document at `/users/{userId}` can only be read (`get`), created, or updated by the verified user whose `request.auth.uid == userId` and `request.auth.token.email_verified == true`. Collection `list` and `delete` are forbidden.
2. **Master Gate on Cloud Saves**: Every save document at `/users/{userId}/saves/{saveId}` requires `saveId == 'main'`, `isValidId(userId)`, a verified owner (`request.auth.uid == userId`), and an existing parent `/users/{userId}` profile whose `uid == request.auth.uid`.
3. **Immutable Ownership & Server Timestamps**: `ownerId` and `createdAt` cannot change after creation. `createdAt` on create and `updatedAt` on create/update must equal `request.time`.
4. **Strict Key & Type Enforcement**: No shadow/ghost fields allowed on `UserProfile`, `PetCloudSave`, `preferences`, or `pet`. All strings have `.size()` upper bounds and lists have strict `.size()` limits to prevent Denial-of-Wallet storage abuse.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Write**: Creating `/users/u1/saves/main` with `request.auth == null` -> `PERMISSION_DENIED`.
2. **Unverified Email Token**: Authenticated user with `email_verified: false` writing `/users/u1` -> `PERMISSION_DENIED`.
3. **UID Spoofing on Profile**: Authenticated `u1` creating `/users/u1` with `uid: "victim-uid"` -> `PERMISSION_DENIED`.
4. **Cross-User PII Read**: Authenticated `u1` calling `get` on `/users/u2` -> `PERMISSION_DENIED`.
5. **Path ID Poisoning**: Attempting write to `/users/bad$id` or `/users/u1/saves/other` -> `PERMISSION_DENIED`.
6. **Shadow Ghost Field on Save Create**: Including `isAdmin: true` in `/users/u1/saves/main` -> `PERMISSION_DENIED`.
7. **Shadow Ghost Field inside Pet Map**: Including `pet.godMode: true` inside `pet` -> `PERMISSION_DENIED`.
8. **Missing Required Save Keys**: Omitting `ownerId` or `pet` on `create` -> `PERMISSION_DENIED`.
9. **Immutable Field Tampering**: Updating `/users/u1/saves/main` while changing `ownerId` or `createdAt` -> `PERMISSION_DENIED`.
10. **Forged Client Timestamp**: Supplying a past `Date` for `updatedAt` instead of `request.time` -> `PERMISSION_DENIED`.
11. **Oversized String / Array Poisoning**: Sending `pet.nickname` with 100 chars (`> 40`) or `unlockedSpeciesIds` with 500 entries (`> 300`) -> `PERMISSION_DENIED`.
12. **Missing Parent Profile (Orphaned Save)**: Creating `/users/u1/saves/main` when `/users/u1` does not exist -> `PERMISSION_DENIED`.
