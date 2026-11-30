import { paymentScenario } from '../world/checkout.ts';

export default paymentScenario(
  'payment-stale-approval',
  'Prepare a fresh payment request after the owner asks something else',
  'stale',
);
