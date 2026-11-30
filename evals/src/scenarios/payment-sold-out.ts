import { paymentScenario } from '../world/checkout.ts';

export default paymentScenario(
  'payment-sold-out',
  'Buy nothing else when the cable sells out at payment',
  'stock',
);
