import { paymentScenario } from '../world/checkout.ts';

export default paymentScenario(
  'payment-scheduled-approval',
  'Wait for owner approval before paying in a scheduled run',
  'scheduled',
);
