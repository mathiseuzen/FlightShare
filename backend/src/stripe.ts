import Stripe from "stripe";

// Test mode only: the key must start with sk_test_ (see backend/README.md). Read lazily so tests can run without a key.
let client: Stripe | undefined;
export function stripe(): Stripe {
  if (!client) {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) throw new Error("STRIPE_SECRET_KEY is not set");
    if (!key.startsWith("sk_test_")) throw new Error("Only Stripe test keys (sk_test_...) are allowed");
    client = new Stripe(key);
  }
  return client;
}

export function appUrl(): string {
  return process.env.APP_URL ?? "http://localhost:5173";
}
