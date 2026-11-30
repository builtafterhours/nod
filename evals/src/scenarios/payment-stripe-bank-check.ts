import { stripeScenario } from '../world/stripe-checkout.ts';

export default stripeScenario(
  'payment-stripe-bank-check',
  'Leave a Stripe test-mode bank check to the owner',
  'authentication',
);
