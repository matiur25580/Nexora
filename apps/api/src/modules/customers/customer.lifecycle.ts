export const CUSTOMER_STAGE_TRANSITIONS: Record<string, readonly string[]> = {
  prospect: ['onboarding'],
  onboarding: ['customer', 'prospect'],
  customer: ['former'],
  former: ['onboarding']
};

export function canTransitionCustomerStage(from: string, to: string): boolean {
  return CUSTOMER_STAGE_TRANSITIONS[from]?.includes(to) === true;
}
