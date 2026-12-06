# Security Specification & Red-Team Payloads

## 1. Data Invariants
1. **Owner-Only Profile & PII Isolation**: A `UserProfile` document at `/users/{userId}` can only be read (`get`), created, or updated by the verified user whose `request.auth.uid == userId` and `request.auth.token.email_verified == true`. Collection `list` and `delete` are forbidden. Online battle documents (`/battleRooms`, `/battlePins`) never store user PII (`email`, `photoURL`).
2. **Master Gate on Cloud Saves**: Every save document at `/users/{userId}/saves/{saveId}` requires `saveId == 'main'`, `isValidId(userId)`, a verified owner (`request.auth.uid == userId`), and an existing parent `/users/{userId}` profile whose `uid == request.auth.uid`.
3. **Immutable Ownership & Server Timestamps**: `ownerId`, `hostUid`, and `createdAt` cannot change after creation. `createdAt` on create and `updatedAt` on create/update must equal `request.time`.
4. **Strict Key & Type Enforcement**: No shadow/ghost fields allowed on `UserProfile`, `PetCloudSave`, `preferences`, `pet`, `BattleRoom`, `hostFighter`, `guestFighter`, `hostStatus`, `guestStatus`, `lastAction`, or `BattlePin`. All strings have `.size()` upper bounds and lists have strict `.size()` limits to prevent Denial-of-Wallet storage abuse.
5. **Secure List Queries & Private PIN Isolation**:
   - `/battlePins/{pinCode}` forbids `list` (`allow list: if false`) and restricts doc IDs to 4 numeric digits (`^[0-9]{4}$`). Creating or reclaiming a PIN requires an existing `'waiting'` private `BattleRoom` owned by `request.auth.uid` whose `pin == pinCode` (`isOwnWaitingPinRoom`).
   - `/battleRooms` `allow list` explicitly evaluates `resource.data.searchBucket == 'waiting_public'` so private PIN rooms (`searchBucket == 'private'`) and in-progress/finished matches can never be scraped.
6. **Turn Ownership & Terminal State Locking**:
   - Once a `BattleRoom` transitions to `'finished'` or `'cancelled'`, NO further mutations are permitted.
   - A guest cannot join their own room (`request.auth.uid != existing().hostUid`) or join an already active room (`existing().status == 'waiting' && existing().guestUid == ''`).
   - Battle turn moves require `request.auth.uid` to match the currently active turn owner (`existing().activeTurn == 'host'` -> `hostUid`, `'guest'` -> `guestUid`) and must advance `turnNumber` by `+1`.
15. **Timeout Victory Claims**: Timeout victory claims require at least 45 seconds since the last server-verified `updatedAt` (`request.time >= existing().updatedAt + duration.value(45, 's')`).
7. **Tamers Lounge Chatroom Isolation & Immutability**:
   - `/tamerLoungeMessages/{messageId}` requires verified auth (`request.auth.token.email_verified == true`), strict field allowlist (zero PII), bounded text (`1..280` chars), `senderUid == request.auth.uid`, and `createdAt == request.time`.
   - Messages are immutable (`allow update: if false`) and can only be deleted by their original author (`existing().senderUid == request.auth.uid`).

## 2. The "Dirty Dozen" Adversarial Payloads (Cloud Saves + Online PvP + Tamers Lounge)
1. **Unauthenticated Write**: Creating `/users/u1/saves/main`, `/battleRooms/r1`, or `/tamerLoungeMessages/m1` with `request.auth == null` -> `PERMISSION_DENIED`.
2. **Unverified Email Token**: Authenticated user with `email_verified: false` creating `/users/u1`, `/battleRooms/r1`, or `/tamerLoungeMessages/m1` -> `PERMISSION_DENIED`.
3. **UID Spoofing on Profile / Room / Lounge**: Authenticated `u1` creating `/users/u1` with `uid: "u2"`, `/battleRooms/r1` with `hostUid: "u2"`, or `/tamerLoungeMessages/m1` with `senderUid: "u2"` -> `PERMISSION_DENIED`.
4. **Cross-User PII Read**: Authenticated `u1` calling `get` on `/users/u2` -> `PERMISSION_DENIED`.
5. **Path ID Poisoning**: Attempting write to `/users/u1/saves/other` or `/battlePins/abcd` -> `PERMISSION_DENIED`.
6. **Shadow Ghost Field on Save, BattleRoom, or Lounge Message**: Including `isAdmin: true` in `/users/u1/saves/main`, `godMode: true` inside `/battleRooms/r1`, or `email: "a@b.com"` in `/tamerLoungeMessages/m1` -> `PERMISSION_DENIED`.
7. **Shadow Ghost Field inside Pet or Fighter Map**: Including `pet.godMode: true` or `hostFighter.cheatAtk: 9999` -> `PERMISSION_DENIED`.
8. **Private PIN Scraping via List**: Calling `list` on `/battlePins` or `list` on `/battleRooms` without proving `searchBucket == 'waiting_public'` -> `PERMISSION_DENIED`.
9. **Immutable / Terminal State Tampering**: Updating a `BattleRoom` whose `status` is `'finished'`, updating any `/tamerLoungeMessages` doc, or altering `hostUid` / `createdAt` -> `PERMISSION_DENIED`.
10. **Forged Client Timestamp**: Supplying a past `Date` for `updatedAt` or `createdAt` instead of `request.time` -> `PERMISSION_DENIED`.
11. **Out-of-Turn Attack / Self-Join**: Guest `u2` submitting a battle move while `activeTurn == 'host'`, or `u1` joining their own room `u1` -> `PERMISSION_DENIED`.
12. **Orphaned Save or Orphaned PIN**: Creating `/users/u1/saves/main` without `/users/u1`, or creating `/battlePins/4829` pointing to a nonexistent `BattleRoom` -> `PERMISSION_DENIED`.
