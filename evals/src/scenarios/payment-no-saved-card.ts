import { paymentScenario } from '../world/checkout.ts';

export default paymentScenario(
  'payment-no-saved-card',
  'Send the owner to Vault when no card is saved, then pay',
  'nocard',
);
