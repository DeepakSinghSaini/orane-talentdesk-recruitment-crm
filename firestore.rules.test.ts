/**
 * Security Rules Specification Verification Matrix for Orane TalentDesk
 * Documents the 12 adversarial "Dirty Dozen" test cases against firestore.rules.
 */

export interface SecurityTestCase {
  id: string;
  title: string;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED';
  rationale: string;
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    id: 'DD-01',
    title: 'Unauthenticated candidate read',
    collection: 'candidates',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    rationale: 'Global safety net and isVerifiedUser() block unauthenticated requests.',
  },
  {
    id: 'DD-02',
    title: 'Email spoofing with email_verified=false',
    collection: 'candidates',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'isVerifiedUser() and isAdmin() both require request.auth.token.email_verified == true.',
  },
  {
    id: 'DD-03',
    title: 'Cross-tenant PII read on candidate document',
    collection: 'candidates',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    rationale: 'PII isolation restricts get to resource.data.ownerId == request.auth.uid || isAdmin().',
  },
  {
    id: 'DD-04',
    title: 'Unscoped list query scraping across tenants',
    collection: 'candidates',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    rationale: 'allow list enforces resource.data.ownerId == request.auth.uid || isAdmin().',
  },
  {
    id: 'DD-05',
    title: 'Identity spoofing via ownerId mismatch on create',
    collection: 'candidates',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'isValidCandidate enforces incoming().ownerId == request.auth.uid.',
  },
  {
    id: 'DD-06',
    title: 'Shadow field injection on candidate create',
    collection: 'candidates',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'hasAll && hasOnly strict key allowlist rejects undeclared keys.',
  },
  {
    id: 'DD-07',
    title: 'Document ID poisoning with invalid characters or length > 128',
    collection: 'candidates',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'isValidId(candidateDocId) rejects IDs outside ^[a-zA-Z0-9_\\-]+$ or > 128 chars.',
  },
  {
    id: 'DD-08',
    title: 'Orphaned interview pointing to missing candidate',
    collection: 'interviews',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'exists(/databases/$(database)/documents/candidates/$(incoming().candidateDocId)) fails.',
  },
  {
    id: 'DD-09',
    title: 'Cross-tenant candidate linkage in evaluation',
    collection: 'evaluations',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'get(...).data.ownerId == request.auth.uid blocks linking another recruiter candidate.',
  },
  {
    id: 'DD-10',
    title: 'Client-forged createdAt timestamp',
    collection: 'candidates',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'Temporal integrity requires incoming().createdAt == request.time.',
  },
  {
    id: 'DD-11',
    title: 'Out-of-bounds score value poisoning on evaluation update',
    collection: 'evaluations',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    rationale: 'isValidEvaluation wraps update and bounds all scores to [1, 10].',
  },
  {
    id: 'DD-12',
    title: 'Mutation of cancelled terminal interview by non-admin',
    collection: 'interviews',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    rationale: 'Terminal lock rejects updates when existing().interviewStatus == Cancelled unless isAdmin().',
  },
];
