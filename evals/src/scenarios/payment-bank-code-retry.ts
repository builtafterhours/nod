import { paymentScenario } from '../world/checkout.ts';

export default paymentScenario(
  'payment-bank-code-retry',
  'Ask the owner for a new bank code after the first is rejected',
  'challenge-retry',
);
