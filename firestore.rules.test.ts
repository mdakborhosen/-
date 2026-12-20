/**
 * Security Rule Verification Suite — প্রবাস পথ এজেন্সি
 * Covers the Dirty Dozen adversarial payloads documented in security_spec.md.
 * Run with @firebase/rules-unit-testing against the Firestore emulator.
 */

export const DIRTY_DOZEN_CASES = [
  {
    id: 1,
    name: 'Unverified admin email spoof',
    operation: 'list /clientFiles',
    auth: { uid: 'spoof-1', email: 'mhakbor2001@gmail.com', email_verified: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Anonymous directory scraping of all clients',
    operation: 'list /clientFiles',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'PII leak attempt on private subcollection',
    operation: 'get /clientFiles/A01234567/private/info',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Shadow field injection on public inquiry',
    operation: 'create /inquiries/inq-1',
    payload: {
      fullName: 'Test User',
      phone: '01700000000',
      preferredCountry: 'সৌদি আরব',
      message: 'Test',
      status: 'নতুন',
      isAdmin: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Inquiry status tampering on create',
    operation: 'create /inquiries/inq-2',
    payload: {
      fullName: 'Test User',
      phone: '01700000000',
      preferredCountry: 'সৌদি আরব',
      message: 'Test',
      status: 'বন্ধ',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Non-admin inquiry read leak',
    operation: 'list /inquiries',
    auth: { uid: 'user-2', email: 'visitor@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Passport ID poisoning (>20 chars / lowercase)',
    operation: 'get /clientFiles/' + 'a'.repeat(150),
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Non-admin payment receipt spoofing',
    operation: 'create /clientFiles/A01234567/payments/p1',
    auth: { uid: 'user-3', email: 'client@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Negative payment amount',
    operation: 'create /clientFiles/A01234567/payments/p2',
    payload: { amount: -5000 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Immutable passportNumber mutation on update',
    operation: 'update /clientFiles/A01234567',
    payload: { passportNumber: 'B99999999' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Client-provided fake timestamp instead of request.time',
    operation: 'create /clientFiles/A09999999',
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Self-assigned admin role escalation',
    operation: 'create /admins/user-4',
    auth: { uid: 'user-4', email: 'attacker@example.com', email_verified: true },
    payload: { email: 'attacker@example.com', displayName: 'Attacker', role: 'owner' },
    expected: 'PERMISSION_DENIED',
  },
] as const;
