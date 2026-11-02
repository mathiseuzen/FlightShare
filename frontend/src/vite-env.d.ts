/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Stripe publishable key (test mode). Without it, a simulated card form is used. */
  readonly VITE_STRIPE_PUBLISHABLE_KEY?: string;
  /** Set to "0" to turn off the browser-side simulation of routes the back-end has not built yet. */
  readonly VITE_USE_MOCKS?: string;
}
