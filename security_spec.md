# Security Specification: Orane TalentDesk Firestore Rules

## Data Invariants
1. **Strict Authentication & Email Verification**: All access to `/candidates`, `/interviews`, `/evaluations`, `/workspaceSettings`, and `/seedStatus` requires an authenticated Firebase user with `request.auth.token.email_verified == true`.
2. **PII Isolation & Workspace Ownership**: Candidates contain PII (`email`, `phone`). Only the document owner (`ownerId == request.auth.uid`) or a verified admin (`isAdmin()`) may `get`, `list`, `create`, `update`, or `delete` records.
3. **Referential Integrity (No Orphaned Records)**: Every `/interviews` and `/evaluations` document MUST reference an existing `/candidates/{candidateDocId}` document owned by `request.auth.uid`.
4. **Immutable Ownership & Timestamps**: `ownerId` and `createdAt` cannot be modified after creation. `createdAt == request.time` on creation and `updatedAt == request.time` on creation and update.
5. **Terminal State Protection**: Cancelled interviews cannot be reopened or mutated by non-admins (`existing().interviewStatus != 'Cancelled'`).
6. **Strict Key & Size Enforcement**: Every create enforces `keys().hasAll(...) && keys().hasOnly(...)` and every update enforces `affectedKeys().hasOnly(...)` per named action. Every string has an explicit `.size()` bound.

## Dirty Dozen Adversarial Payloads
1. **Unauthenticated Read**: `GET /candidates/cand_1` with `auth: null` -> `PERMISSION_DENIED`.
2. **Unverified Email Spoof**: `CREATE /candidates/cand_1` with `auth: { uid: 'u1', token: { email: 'deepaksinghsaini40@gmail.com', email_verified: false } }` -> `PERMISSION_DENIED`.
3. **Cross-Tenant PII Read**: `GET /candidates/cand_1` (owned by `u1`) as `u2` -> `PERMISSION_DENIED`.
4. **Blanket List Query Scraping**: `LIST /candidates` without `where('ownerId', '==', uid)` as `u2` -> `PERMISSION_DENIED`.
5. **Identity Spoofing on Create**: `CREATE /candidates/cand_2` as `u1` with `ownerId: 'u2'` -> `PERMISSION_DENIED`.
6. **Shadow Ghost Field Injection**: `CREATE /candidates/cand_2` with extra `{ isApproved: true }` -> `PERMISSION_DENIED`.
7. **ID Poisoning (Oversized Path Variable)**: `CREATE /candidates/<200-char-invalid-id$%>` -> `PERMISSION_DENIED`.
8. **Orphaned Interview Creation**: `CREATE /interviews/int_99` referencing nonexistent `candidateDocId: 'missing_cand'` -> `PERMISSION_DENIED`.
9. **Cross-Tenant Candidate Hijack in Evaluation**: `CREATE /evaluations/eval_1` as `u2` referencing `candidateDocId` owned by `u1` -> `PERMISSION_DENIED`.
10. **Server Timestamp Forgery**: `CREATE /candidates/cand_3` with client-supplied `createdAt` instead of `request.time` -> `PERMISSION_DENIED`.
11. **Value Poisoning on Update**: `UPDATE /evaluations/eval_1` with `communicationScore: 99` (out of 1-10 range) -> `PERMISSION_DENIED`.
12. **Terminal Cancelled Interview Mutation**: `UPDATE /interviews/int_cancelled` as non-admin when `existing().interviewStatus == 'Cancelled'` -> `PERMISSION_DENIED`.
