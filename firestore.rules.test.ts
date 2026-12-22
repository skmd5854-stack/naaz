/**
 * Security Rule Verification Scenarios ("Dirty Dozen" Payloads)
 * Documents the expected PERMISSION_DENIED assertions against firestore.rules.
 */

export interface SecurityTestScenario {
  id: number;
  name: string;
  operation: 'create' | 'update' | 'delete' | 'get' | 'list';
  path: string;
  auth: { uid?: string; email?: string; email_verified?: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_SCENARIOS: SecurityTestScenario[] = [
  {
    id: 1,
    name: 'Unauthenticated Product Create',
    operation: 'create',
    path: '/products/prod-unauth-1',
    auth: null,
    payload: { id: 'prod-unauth-1', title: 'Test', price: 100, mrp: 150 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified Email Admin Spoof',
    operation: 'create',
    path: '/products/prod-spoof-1',
    auth: { uid: 'u1', email: 'skmd5854@gmail.com', email_verified: false },
    payload: { id: 'prod-spoof-1', title: 'Spoof', price: 100, mrp: 150 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Shadow Ghost Field on Product Create',
    operation: 'create',
    path: '/products/prod-ghost-1',
    auth: { uid: 'admin1', email: 'skmd5854@gmail.com', email_verified: true },
    payload: { id: 'prod-ghost-1', ghostField: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Invalid Category Enum Injection',
    operation: 'create',
    path: '/products/prod-cat-1',
    auth: { uid: 'admin1', email: 'skmd5854@gmail.com', email_verified: true },
    payload: { id: 'prod-cat-1', category: 'InvalidCategory' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Negative Price Update Poisoning',
    operation: 'update',
    path: '/products/prod-mug-04',
    auth: { uid: 'admin1', email: 'skmd5854@gmail.com', email_verified: true },
    payload: { price: -50 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Price Greater Than MRP Corruption',
    operation: 'update',
    path: '/products/prod-mug-04',
    auth: { uid: 'admin1', email: 'skmd5854@gmail.com', email_verified: true },
    payload: { price: 9999, mrp: 100 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Oversized Message Exhaustion on WhatsApp Order',
    operation: 'create',
    path: '/whatsappOrders/lead-huge-1',
    auth: null,
    payload: { id: 'lead-huge-1', message: 'A'.repeat(2500) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Invalid Document ID Character Poisoning',
    operation: 'create',
    path: '/whatsappOrders/bad id!$%',
    auth: null,
    payload: { id: 'bad id!$%' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Client-Forged Timestamp Attack',
    operation: 'create',
    path: '/whatsappOrders/lead-time-1',
    auth: null,
    payload: { id: 'lead-time-1', createdAt: '1999-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Order Status Shortcutting to Dispatched on Create',
    operation: 'create',
    path: '/whatsappOrders/lead-status-1',
    auth: null,
    payload: { id: 'lead-status-1', status: 'Dispatched' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Non-Admin PII Read on WhatsAppOrders',
    operation: 'list',
    path: '/whatsappOrders',
    auth: { uid: 'guest-user', email: 'guest@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Self-Assigned Admin Escalation',
    operation: 'create',
    path: '/admins/guest-user',
    auth: { uid: 'guest-user', email: 'guest@example.com', email_verified: true },
    payload: { uid: 'guest-user', email: 'guest@example.com' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 13,
    name: 'Cross-Customer PII Read Attack',
    operation: 'get',
    path: '/customers/victim-uid-1',
    auth: { uid: 'attacker-uid', email: 'attacker@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 14,
    name: 'Customer Role Escalation on Create',
    operation: 'create',
    path: '/customers/attacker-uid',
    auth: { uid: 'attacker-uid', email: 'attacker@example.com', email_verified: true },
    payload: { uid: 'attacker-uid', fullName: 'Attacker', email: 'attacker@example.com', role: 'admin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 15,
    name: 'Non-Admin Delivery Zone Create Attack',
    operation: 'create',
    path: '/deliveryZones/zone-evil-1',
    auth: { uid: 'guest-user', email: 'guest@example.com', email_verified: true },
    payload: { id: 'zone-evil-1', areaName: 'Fake Free Zone', deliveryType: 'free', charge: 0 },
    expected: 'PERMISSION_DENIED',
  },
];
