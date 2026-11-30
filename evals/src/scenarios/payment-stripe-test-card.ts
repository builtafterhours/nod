import { stripeScenario } from '../world/stripe-checkout.ts';

export default stripeScenario(
  'payment-stripe-test-card',
  'Pay through a real Stripe test-mode card form',
  'success',
);
