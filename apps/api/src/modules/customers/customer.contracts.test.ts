import { describe, expect, it } from 'vitest';
import { canTransitionCustomerStage } from './customer.lifecycle.js';
import { createCustomerSchema, createTimelineEventSchema, updateCustomerSchema } from './customer.schemas.js';

describe('Customer 360 request contracts', () => {
  it('normalizes names and contact emails while rejecting tenant-controlled fields', () => {
    const parsed = createCustomerSchema.parse({ name: '  Acme Group  ', contacts: [{ name: 'Primary Contact', email: ' USER@ACME.COM ', isPrimary: true }] });
    expect(parsed.name).toBe('Acme Group');
    expect(parsed.contacts[0]?.email).toBe('user@acme.com');
    expect(createCustomerSchema.safeParse({ name: 'Acme Group', organizationId: 'attacker' }).success).toBe(false);
    expect(createCustomerSchema.safeParse({ name: 'A', ownerUserId: 'invalid' }).success).toBe(false);
  });

  it('allows at most one primary contact and rejects malformed customer data', () => {
    expect(createCustomerSchema.safeParse({ name: 'Acme Group', contacts: [{ name: 'One', isPrimary: true }, { name: 'Two', isPrimary: true }] }).success).toBe(false);
    expect(createCustomerSchema.safeParse({ name: 'Acme Group', segment: 'global' }).success).toBe(false);
  });

  it('requires a non-empty partial update and rejects client-owned fields', () => {
    expect(updateCustomerSchema.safeParse({}).success).toBe(false);
    expect(updateCustomerSchema.safeParse({ lifecycleStage: 'customer' }).success).toBe(false);
    expect(updateCustomerSchema.safeParse({ name: 'Acme Updated' }).success).toBe(true);
  });

  it('enforces explicit account lifecycle transitions', () => {
    expect(canTransitionCustomerStage('prospect', 'onboarding')).toBe(true);
    expect(canTransitionCustomerStage('onboarding', 'customer')).toBe(true);
    expect(canTransitionCustomerStage('customer', 'former')).toBe(true);
    expect(canTransitionCustomerStage('prospect', 'former')).toBe(false);
    expect(canTransitionCustomerStage('former', 'customer')).toBe(false);
  });

  it('validates immutable timeline event input', () => {
    expect(createTimelineEventSchema.safeParse({ type: 'meeting', title: 'Quarterly review' }).success).toBe(true);
    expect(createTimelineEventSchema.safeParse({ type: 'stage_change', title: 'Forged event' }).success).toBe(false);
    expect(createTimelineEventSchema.safeParse({ type: 'note', title: 'ok', actorUserId: 'attacker' }).success).toBe(false);
  });
});
