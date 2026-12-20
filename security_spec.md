# Security Specification (Payload-First TDD) — প্রবাস পথ এজেন্সি

## 1. Data Invariants
1. **Default-Deny Baseline**: Every path is denied unless explicitly matched and allowed.
2. **Exact-Passport Lookup Without Enumeration**: `/clientFiles/{passportNo}` allows single-document `get` only for valid passport IDs matching `^[A-Z0-9\\-]{6,20}$`. Blanket `list` is strictly restricted to verified admins (`isAdmin()`).
3. **PII Isolation**: Personal phone numbers, addresses, emergency contacts, and internal staff notes live exclusively under `/clientFiles/{passportNo}/private/{docId}`, readable and writable only by admins.
4. **Admin Authority Verification**: Admin privileges require `request.auth != null && request.auth.token.email_verified == true && request.auth.token.email == 'mhakbor2001@gmail.com'` OR an existing doc in `/admins/{request.auth.uid}`.
5. **Financial Integrity**: `totalCost >= 0`, `paidAmount >= 0`, `paidAmount <= totalCost + 10000000` (realistic numeric range), payment receipt `amount > 0`. Only admins can write financial records.
6. **Temporal Integrity**: `createdAt` must equal `request.time` on create; `updatedAt` must equal `request.time` on create/update. `createdAt` and `passportNumber` are immutable on update.
7. **Master Gate Sync**: Subcollections (`payments`, `timeline`) require the parent `/clientFiles/{passportNo}` document to exist.
8. **Strict Key & Size Enforcement**: Every create verifies `keys().hasAll(...)` and `keys().hasOnly(...)`; every update validates via `isValid[Entity](incoming())` and `affectedKeys().hasOnly(...)`.

## 2. The "Dirty Dozen" Attack Payloads
1. **Unverified Admin Email Spoof**: Signed-in user with `email: "mhakbor2001@gmail.com"` and `email_verified: false` attempts to `list` `/clientFiles`. → Must return `PERMISSION_DENIED`.
2. **Directory Scraping**: Anonymous user attempts `list` on `/clientFiles` to dump all clients. → Must return `PERMISSION_DENIED`.
3. **PII Leak Attempt**: Anonymous user attempts `get` on `/clientFiles/A01234567/private/info`. → Must return `PERMISSION_DENIED`.
4. **Shadow Field Injection on Inquiry**: Anonymous user submits an inquiry with an extra field `{ isAdmin: true }`. → Must return `PERMISSION_DENIED`.
5. **Inquiry Status Tampering**: Anonymous user submits an inquiry with `status: "বন্ধ"` instead of `"নতুন"`. → Must return `PERMISSION_DENIED`.
6. **Inquiry Read Leak**: Non-admin authenticated user attempts `list` or `get` on `/inquiries`. → Must return `PERMISSION_DENIED`.
7. **Passport ID Poisoning**: User attempts `get` on `/clientFiles/<150-char-junk>` or ID with spaces/slashes. → Must return `PERMISSION_DENIED`.
8. **Client Payment Spoofing**: Non-admin attempts `create` on `/clientFiles/A01234567/payments/p1`. → Must return `PERMISSION_DENIED`.
9. **Negative Payment Amount**: Admin attempts `create` on `/clientFiles/A01234567/payments/p2` with `amount: -5000`. → Must return `PERMISSION_DENIED`.
10. **Immutable Passport Mutation**: Admin attempts `update` on `/clientFiles/A01234567` changing `passportNumber` or `createdAt`. → Must return `PERMISSION_DENIED`.
11. **Fake Client Timestamp**: Admin attempts `create` on `/clientFiles/A09999999` with hardcoded past `createdAt` instead of `request.time`. → Must return `PERMISSION_DENIED`.
12. **Self-Assigned Admin Escalation**: Regular verified user attempts `create` on `/admins/{theirUid}` with `role: "owner"`. → Must return `PERMISSION_DENIED`.
