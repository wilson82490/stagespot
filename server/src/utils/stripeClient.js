import Stripe from 'stripe';

let client;

export function isStripeConfigured() {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

/** Reuse one Stripe client. Returns null when the key is not set (local demo). */
export function getStripe() {
  if (!isStripeConfigured()) return null;
  if (!client) {
    client = new Stripe(process.env.STRIPE_SECRET_KEY);
  }
  return client;
}
