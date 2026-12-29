import { beforeEach, expect, test, vi } from "vitest";

const firebaseAuth = vi.hoisted(() => ({
  browserPopupRedirectResolver: { name: "browserPopupRedirectResolver" },
  connectAuthEmulator: vi.fn(),
  createUserWithEmailAndPassword: vi.fn(),
  getAuth: vi.fn(),
  getRedirectResult: vi.fn(),
  GoogleAuthProvider: vi.fn(),
  initializeAuth: vi.fn(),
  sendEmailVerification: vi.fn(),
  sendPasswordResetEmail: vi.fn(),
  setPersistence: vi.fn(),
  signInWithEmailAndPassword: vi.fn(),
  signInWithPopup: vi.fn(),
  signInWithRedirect: vi.fn(),
  signOut: vi.fn(),
}));

const firebaseApp = vi.hoisted(() => ({
  getApp: vi.fn(),
  getApps: vi.fn(),
  initializeApp: vi.fn(),
}));

vi.mock("firebase/app", () => firebaseApp);

vi.mock("firebase/auth", () => ({
  ...firebaseAuth,
  inMemoryPersistence: { type: "NONE" },
}));

import * as client from "./client.ts";

beforeEach(() => {
  vi.clearAllMocks();
  firebaseApp.getApps.mockReturnValue([]);
  firebaseApp.initializeApp.mockReturnValue({ name: "[DEFAULT]" });
});

test("builds Firebase client configuration from the statically exposed public environment", () => {
  const environment = {
    NEXT_PUBLIC_FIREBASE_API_KEY: "api-key",
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: "farm2fork.example.com",
    NEXT_PUBLIC_FIREBASE_PROJECT_ID: "farm2fork",
    NEXT_PUBLIC_FIREBASE_APP_ID: "web-app-id",
    NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: "sender-id",
  };

  const clientModule = client as Record<string, unknown>;
  expect(clientModule.firebasePublicEnvironment).toEqual({
    NEXT_PUBLIC_FIREBASE_API_KEY: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN:
      process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    NEXT_PUBLIC_FIREBASE_PROJECT_ID: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    NEXT_PUBLIC_FIREBASE_APP_ID: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
    NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID:
      process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  });
  expect(client.getFirebaseClientConfig(environment)).toEqual({
    apiKey: "api-key",
    authDomain: "farm2fork.example.com",
    projectId: "farm2fork",
    appId: "web-app-id",
    messagingSenderId: "sender-id",
  });
});

test("derives the hosted Firebase auth domain for local HTTP", () => {
  const environment = {
    NEXT_PUBLIC_FIREBASE_API_KEY: "api-key",
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: "farm2fork.example.com",
    NEXT_PUBLIC_FIREBASE_PROJECT_ID: "farm2fork",
    NEXT_PUBLIC_FIREBASE_APP_ID: "web-app-id",
    NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: "sender-id",
  };

  expect(
    client.resolveFirebaseAuthDomain(environment, {
      protocol: "http:",
      hostname: "localhost",
    }),
  ).toBe("farm2fork.firebaseapp.com");
});

test("keeps the configured app auth domain for HTTPS", () => {
  const environment = {
    NEXT_PUBLIC_FIREBASE_API_KEY: "api-key",
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: "farm2fork.example.com",
    NEXT_PUBLIC_FIREBASE_PROJECT_ID: "farm2fork",
    NEXT_PUBLIC_FIREBASE_APP_ID: "web-app-id",
    NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: "sender-id",
  };

  expect(
    client.resolveFirebaseAuthDomain(environment, {
      protocol: "https:",
      hostname: "farm2fork.example.com",
    }),
  ).toBe("farm2fork.example.com");
});

test("uses a Google popup from local HTTP and rethrows popup-blocked without redirecting", async () => {
  const user = { email: "farmer@example.com" };
  firebaseAuth.signInWithPopup.mockResolvedValueOnce({ user });

  await expect(
    client.signInWithGoogleForOrigin(
      { config: { authDomain: "farm2fork.firebaseapp.com" } } as never,
      {} as never,
      { protocol: "http:", hostname: "127.0.0.1" },
    ),
  ).resolves.toBe(user);

  expect(firebaseAuth.signInWithPopup).toHaveBeenCalledOnce();
  expect(firebaseAuth.signInWithRedirect).not.toHaveBeenCalled();

  const blocked = Object.assign(new Error("Popup blocked"), {
    code: "auth/popup-blocked",
  });
  firebaseAuth.signInWithPopup.mockRejectedValueOnce(blocked);

  await expect(
    client.signInWithGoogleForOrigin(
      { config: { authDomain: "farm2fork.firebaseapp.com" } } as never,
      {} as never,
      { protocol: "http:", hostname: "localhost" },
    ),
  ).rejects.toBe(blocked);

  expect(firebaseAuth.signInWithRedirect).not.toHaveBeenCalled();
});

test("uses a Google popup from HTTPS with a cross-origin firebaseapp.com authDomain", async () => {
  const user = { email: "buyer@example.com" };
  firebaseAuth.signInWithPopup.mockResolvedValue({ user });

  await expect(
    client.signInWithGoogleForOrigin(
      { config: { authDomain: "farm2fork-2a5b9.firebaseapp.com" } } as never,
      {} as never,
      { protocol: "https:", hostname: "farm2fork.tech" },
    ),
  ).resolves.toBe(user);

  expect(firebaseAuth.signInWithPopup).toHaveBeenCalledOnce();
  expect(firebaseAuth.signInWithRedirect).not.toHaveBeenCalled();
});

test("rethrows popup-blocked on HTTPS when authDomain is cross-origin", async () => {
  const blocked = Object.assign(new Error("Popup blocked"), {
    code: "auth/popup-blocked",
  });
  firebaseAuth.signInWithPopup.mockRejectedValue(blocked);

  await expect(
    client.signInWithGoogleForOrigin(
      { config: { authDomain: "farm2fork-2a5b9.firebaseapp.com" } } as never,
      {} as never,
      { protocol: "https:", hostname: "farm2fork.tech" },
    ),
  ).rejects.toBe(blocked);

  expect(firebaseAuth.signInWithPopup).toHaveBeenCalledOnce();
  expect(firebaseAuth.signInWithRedirect).not.toHaveBeenCalled();
});

test("falls back to redirect on HTTPS when popup is blocked and authDomain is same-origin", async () => {
  const blocked = Object.assign(new Error("Popup blocked"), {
    code: "auth/popup-blocked",
  });
  firebaseAuth.signInWithPopup.mockRejectedValue(blocked);
  firebaseAuth.signInWithRedirect.mockResolvedValue(undefined);

  await expect(
    client.signInWithGoogleForOrigin(
      { config: { authDomain: "farm2fork.tech" } } as never,
      {} as never,
      { protocol: "https:", hostname: "farm2fork.tech" },
    ),
  ).resolves.toBeNull();

  expect(firebaseAuth.signInWithPopup).toHaveBeenCalledOnce();
  expect(firebaseAuth.signInWithRedirect).toHaveBeenCalledOnce();
});

test("initializes Firebase Auth synchronously with in-memory persistence before opening the Google popup", async () => {
  const originalEnv = {
    NEXT_PUBLIC_FIREBASE_API_KEY: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    NEXT_PUBLIC_FIREBASE_PROJECT_ID: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    NEXT_PUBLIC_FIREBASE_APP_ID: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
    NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID:
      process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  };
  const originalLocation = window.location;
  const mockApp = { name: "[DEFAULT]" };
  const mockAuth = { config: { authDomain: "farm2fork-2a5b9.firebaseapp.com" } };
  const user = { email: "farmer@example.com" };

  process.env.NEXT_PUBLIC_FIREBASE_API_KEY = "api-key";
  process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN = "farm2fork-2a5b9.firebaseapp.com";
  process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = "farm2fork-2a5b9";
  process.env.NEXT_PUBLIC_FIREBASE_APP_ID = "web-app-id";
  process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID = "sender-id";

  Object.defineProperty(window, "location", {
    configurable: true,
    value: { protocol: "https:", hostname: "farm2fork.tech" },
  });

  firebaseApp.getApps.mockReturnValue([]);
  firebaseApp.initializeApp.mockReturnValue(mockApp);
  firebaseAuth.initializeAuth.mockReturnValue(mockAuth);
  firebaseAuth.signInWithPopup.mockResolvedValue({ user });

  try {
    vi.resetModules();
    const freshClient = await import("./client.ts");
    const gateway = freshClient.createFirebaseWebAuthGateway();

    const signInPromise = gateway.signInWithGoogle();
    // Popup must be invoked synchronously before any microtask tick.
    expect(firebaseAuth.initializeAuth).toHaveBeenCalledWith(mockApp, {
      persistence: { type: "NONE" },
      popupRedirectResolver: firebaseAuth.browserPopupRedirectResolver,
    });
    expect(firebaseAuth.getAuth).not.toHaveBeenCalled();
    expect(firebaseAuth.setPersistence).not.toHaveBeenCalled();
    expect(firebaseAuth.signInWithPopup).toHaveBeenCalledOnce();

    await expect(signInPromise).resolves.toBe(user);
  } finally {
    Object.defineProperty(window, "location", {
      configurable: true,
      value: originalLocation,
    });
    for (const [key, value] of Object.entries(originalEnv)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});


test("local Firebase initialization accepts the documented blank auth domain", () => {
  const environment = {
    NEXT_PUBLIC_FIREBASE_API_KEY: "key", NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: "",
    NEXT_PUBLIC_FIREBASE_PROJECT_ID: "farm2fork", NEXT_PUBLIC_FIREBASE_APP_ID: "app",
    NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: "sender",
  };
  expect(client.resolveFirebaseClientConfig(environment, { protocol: "http:", hostname: "localhost" }).authDomain).toBe("farm2fork.firebaseapp.com");
  expect(() => client.resolveFirebaseClientConfig(environment, { protocol: "https:", hostname: "farm2fork.org" })).toThrow("NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN");
});
