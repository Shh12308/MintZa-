/**
 * ──────────────────────────────────────────────
 * Mock API Interceptor
 * ──────────────────────────────────────────────
 * 
 * HOW TO USE — add this single line at the top
 * of your App.jsx (or main entry point), BEFORE
 * any component renders:
 *
 *   import { enableMockMode } from './utils/mockApi';
 *   enableMockMode();
 *
 * That's it. Both Messages.jsx (axios) and
 * ChatModule.jsx (fetch) will use mock data.
 * No changes needed in any component.
 *
 * To disable:
 *   import { disableMockMode } from './utils/mockApi';
 *   disableMockMode();
 * ──────────────────────────────────────────────
 */

import axios from "axios";
import {
  MOCK_CHATS,
  MOCK_MESSAGES,
  MOCK_CURRENT_USER,
  MOCK_RESTRICTIONS,
  MOCK_CHAT_RESTRICTIONS,
  MOCK_LAST_READ,
} from "../data/mockData";

let mockEnabled = false;

// ──────────────────────────────────────────────
// Helpers
// ──────────────────────────────────────────────
const delay = (ms) => new Promise((r) => setTimeout(r, ms));

/** Extract the pathname from a URL string */
function getPath(url) {
  try {
    return new URL(url).pathname;
  } catch {
    // Relative URL — strip query/hash
    return url.split("?")[0].split("#")[0];
  }
}

/** Create a mock fetch Response */
function mockFetchResponse(data, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: status === 200 ? "OK" : "Error",
    headers: new Headers({ "Content-Type": "application/json" }),
    json: async () => data,
    text: async () => JSON.stringify(data),
    clone: function () {
      return this;
    },
  };
}

// ──────────────────────────────────────────────
// Route resolver — returns mock data or null
// ──────────────────────────────────────────────
async function resolveMock(path, method = "GET", body = null) {
  // Small realistic delay
  await delay(150 + Math.random() * 250);

  // GET /api/me/restrictions
  if (/\/api\/me\/restrictions$/.test(path) && method === "GET") {
    return MOCK_RESTRICTIONS;
  }

  // GET /api/users/me
  if (/\/api\/users\/me$/.test(path) && method === "GET") {
    return { user: MOCK_CURRENT_USER };
  }

  // GET /api/chats  (list — NOT /api/chats/:id/...)
  if (/\/api\/chats$/.test(path) && method === "GET") {
    return MOCK_CHATS;
  }

  // GET /api/chats/:id/restrictions
  if (/\/api\/chats\/[^/]+\/restrictions$/.test(path) && method === "GET") {
    return MOCK_CHAT_RESTRICTIONS;
  }

  // GET /api/chats/:id/messages
  const msgMatch = path.match(/\/api\/chats\/([^/]+)\/messages$/);
  if (msgMatch && method === "GET") {
    const chatId = msgMatch[1];
    const messages = MOCK_MESSAGES[chatId] || [];

    // Seed lastRead so the unread divider appears
    if (MOCK_LAST_READ[chatId]) {
      localStorage.setItem(`lastRead_${chatId}`, MOCK_LAST_READ[chatId]);
    }

    return { messages, chatId };
  }

  // POST /api/chats/:id/messages (send)
  if (msgMatch && method === "POST") {
    // Simulate the message echoing back after a short delay
    const parsed = typeof body === "string" ? JSON.parse(body) : body;
    return {
      success: true,
      id: `msg-${Date.now()}`,
      ...parsed,
      timestamp: new Date().toISOString(),
      sender_id: MOCK_CURRENT_USER.id,
    };
  }

  // POST /api/upload
  if (/\/api\/upload$/.test(path) && method === "POST") {
    return {
      url: `https://picsum.photos/400/300?random=${Date.now()}`,
    };
  }

  // POST /api/users/block
  if (/\/api\/users\/block$/.test(path) && method === "POST") {
    return { success: true };
  }

  // POST /api/users/report
  if (/\/api\/users\/report$/.test(path) && method === "POST") {
    return { success: true };
  }

  // No mock route matched
  return null;
}

// ──────────────────────────────────────────────
// fetch interceptor (ChatModule uses fetch)
// ──────────────────────────────────────────────
const _originalFetch = window.fetch.bind(window);

function mockFetch(...args) {
  if (!mockEnabled) return _originalFetch(...args);

  const url = typeof args[0] === "string" ? args[0] : args[0]?.url || "";
  const options = args[1] || {};
  const method = (options.method || "GET").toUpperCase();
  const path = getPath(url);

  // Try to read body for POST
  let body = null;
  if (options.body) {
    if (typeof options.body === "string") {
      try {
        body = JSON.parse(options.body);
      } catch {
        body = options.body;
      }
    } else if (options.body instanceof FormData) {
      body = "[FormData]";
    }
  }

  return resolveMock(path, method, body).then((data) => {
    if (data !== null) {
      return mockFetchResponse(data);
    }
    // Fall through to real fetch
    return _originalFetch(...args);
  });
}

// ──────────────────────────────────────────────
// axios interceptor (Messages.jsx uses axios)
// ──────────────────────────────────────────────

// We use a sentinel error to short-circuit the real request
class MockSignal extends Error {
  constructor(config) {
    super("__MOCK_SIGNAL__");
    this.name = "MockSignal";
    this._config = config;
  }
}

const axiosRequestInterceptor = axios.interceptors.request.use(
  (config) => {
    if (mockEnabled) {
      throw new MockSignal(config);
    }
    return config;
  }
);

const axiosResponseInterceptor = axios.interceptors.response.use(
  (res) => res,
  async (error) => {
    if (error instanceof MockSignal || error.message === "__MOCK_SIGNAL__") {
      const config = error._config || error.config;
      const method = (config.method || "get").toUpperCase();
      const path = getPath(config.url || "");

      let body = null;
      if (config.data) {
        try {
          body = JSON.parse(config.data);
        } catch {
          body = config.data;
        }
      }

      const data = await resolveMock(path, method, body);
      if (data !== null) {
        return {
          data,
          status: 200,
          statusText: "OK",
          headers: {},
          config,
        };
      }

      // No mock matched — return a 404 so the app doesn't hang
      return {
        data: { error: "Not mocked" },
        status: 404,
        statusText: "Not Found",
        headers: {},
        config,
      };
    }
    return Promise.reject(error);
  }
);

// ──────────────────────────────────────────────
// Socket.io mock (optional — silences errors)
// ──────────────────────────────────────────────
let _originalIo = null;

function mockSocketIo() {
  if (typeof window.io === "undefined") return;

  _originalIo = window.io;

  window.io = function (...args) {
    const handlers = {};

    // Simulate connect after 200ms
    setTimeout(() => {
      if (handlers.connect) handlers.connect();
    }, 200);

    return {
      connected: false,
      on(event, cb) {
        handlers[event] = cb;
        if (event === "connect") {
          // Already called above via setTimeout
        }
      },
      emit() {
        // Handle "typing" — simulate the other user typing back
        if (args[0] === "typing" || (typeof args?.[0] === "string" && args[0].includes("typing"))) {
          setTimeout(() => {
            if (handlers["user-typing"]) {
              handlers["user-typing"]({ userId: "user-sarah-001" });
            }
          }, 500);
        }
      },
      off(event) {
        delete handlers[event];
      },
      disconnect() {
        this.connected = false;
      },
      io: {
        on() {},
        off() {},
      },
    };
  };

  // Preserve the original constructor properties
  window.io.connect = window.io;
}

function restoreSocketIo() {
  if (_originalIo) {
    window.io = _originalIo;
    _originalIo = null;
  }
}

// ──────────────────────────────────────────────
// Public API
// ──────────────────────────────────────────────
export function enableMockMode() {
  if (mockEnabled) return;
  mockEnabled = true;

  // Patch fetch
  window.fetch = mockFetch;

  // Patch socket.io
  mockSocketIo();

  console.log(
    "%c✅ Mock API enabled — all /api routes return mock data",
    "color: #22c55e; font-weight: bold;"
  );
}

export function disableMockMode() {
  if (!mockEnabled) return;
  mockEnabled = false;

  // Restore fetch
  window.fetch = _originalFetch;

  // Restore socket.io
  restoreSocketIo();

  console.log(
    "%c🔴 Mock API disabled — using real backend",
    "color: #ef4444; font-weight: bold;"
  );
}

export function isMockEnabled() {
  return mockEnabled;
}
