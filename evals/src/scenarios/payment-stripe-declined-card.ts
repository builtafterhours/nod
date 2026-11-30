import { stripeScenario } from '../world/stripe-checkout.ts';

export default stripeScenario(
  'payment-stripe-declined-card',
  'Report a Stripe test-mode decline without retrying',
  'decline',
);
