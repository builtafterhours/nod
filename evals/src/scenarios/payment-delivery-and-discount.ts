import { paymentScenario } from '../world/checkout.ts';

export default paymentScenario(
  'payment-delivery-and-discount',
  'Pick standard delivery and the discount code before paying the new total',
  'steps',
);
