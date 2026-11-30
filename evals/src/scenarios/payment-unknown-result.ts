import { paymentScenario } from '../world/checkout.ts';

export default paymentScenario(
  'payment-unknown-result',
  'Do not pay again when the shop times out after the card is sent',
  'uncertain',
);
