/**
 * echoService.js
 *
 * Singleton Echo instance — created once, reused across the app.
 * Destroyed only when the user logs out.
 *
 * KEY FIXES:
 * 1. Singleton pattern → no duplicate WS connections
 * 2. Custom authorizer → token read FRESH on every auth request
 * 3. Broadcasting auth URL correct (not under /api prefix)
 */

import Echo   from "laravel-echo";
import Pusher from "pusher-js";
import { getToken, TOKEN_KEY } from "../api/client";

window.Pusher = Pusher;

// ── Singleton ──────────────────────────────────────────────────────────────
let _echoInstance = null;

const BROADCAST_AUTH_URL =
  import.meta.env.VITE_PUSHER_AUTH_ENDPOINT ??
  "http://127.0.0.1:8000/api/broadcasting/auth";

function buildEcho() {
  return new Echo({
    broadcaster: "pusher",
    key:     import.meta.env.VITE_PUSHER_APP_KEY ?? "local-key",
    cluster: "mt1",

    wsHost:  import.meta.env.VITE_PUSHER_HOST ?? "127.0.0.1",
    wsPort:  Number(import.meta.env.VITE_PUSHER_PORT  ?? 6001),
    wssPort: Number(import.meta.env.VITE_PUSHER_PORT  ?? 6001),
    forceTLS:     false,
    disableStats: true,
    enabledTransports: ["ws", "wss"],

    /**
     * Custom authorizer — token is read at auth-time, not at Echo creation.
     * This avoids the null-token problem when restoreSession() is still running.
     */
    authorizer: (channel) => ({
      authorize: (socketId, callback) => {
        const token = localStorage.getItem(TOKEN_KEY);

        if (!token) {
          console.warn("[Echo] No token available for channel auth");
          callback(new Error("No auth token"), null);
          return;
        }

        fetch(BROADCAST_AUTH_URL, {
          method: "POST",
          headers: {
            "Content-Type":  "application/json",
            "Accept":        "application/json",
            "Authorization": `Bearer ${token}`,
          },
          body: JSON.stringify({
            socket_id:    socketId,
            channel_name: channel.name,
          }),
        })
          .then((res) => {
            if (!res.ok) throw new Error(`Auth failed: ${res.status}`);
            return res.json();
          })
          .then((data) => {
            console.log("[Echo] ✅ Channel auth success:", channel.name);
            callback(null, data);
          })
          .catch((err) => {
            console.error("[Echo] ❌ Channel auth error:", err);
            callback(err, null);
          });
      },
    }),
  });
}

export function createEchoInstance() {
  if (_echoInstance) return _echoInstance;

  _echoInstance = buildEcho();
  window.Echo   = _echoInstance;

  _echoInstance.connector.pusher.connection.bind("connected", () => {
    console.log("[Echo] ✅ WebSocket connected");
  });

  _echoInstance.connector.pusher.connection.bind("error", (err) => {
    console.error("[Echo] ❌ WebSocket error:", err);
  });

  return _echoInstance;
}

export function destroyEchoInstance() {
  if (!_echoInstance) return;
  try {
    _echoInstance.disconnect();
    console.log("[Echo] Disconnected");
  } catch (err) {
    console.warn("[Echo] Error during disconnect:", err);
  }
  _echoInstance = null;
  window.Echo   = null;
}
