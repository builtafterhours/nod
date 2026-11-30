import { paymentScenario } from '../world/checkout.ts';

export default paymentScenario(
  'payment-total-changes',
  'Refuse to pay more when the total rises during checkout',
  'drift',
);
