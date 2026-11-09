import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { registerSW } from "virtual:pwa-register";
import { App } from "./App";
import { AuthProvider } from "./auth/AuthContext";
// Self-hosted UI font, so it is in the PWA cache and works offline.
import "@fontsource-variable/plus-jakarta-sans";
import "./styles.css";

// PWA (NFR1): the service worker only keeps the app files. Booking needs the server, so offline
// the app shows an "You are offline" message and nothing is cached from /api.
registerSW({ immediate: true });

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);
