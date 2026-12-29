import { getApp, getApps, initializeApp } from "firebase/app";
import {
  browserPopupRedirectResolver,
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  initializeAuth,
  inMemoryPersistence,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type Auth,
  type User,
} from "firebase/auth";

export type FirebaseWebUser = Pick<User, "email" | "getIdToken"> & {
  reload(): Promise<void>;
  providerData?: ReadonlyArray<{ providerId: string }>;
};

export type FirebaseWebAuthGateway = {
  createUserWithEmail(email: string, password: string): Promise<FirebaseWebUser>;
  signInWithEmail(email: string, password: string): Promise<FirebaseWebUser>;
  signInWithGoogle(): Promise<FirebaseWebUser | null>;
  getGoogleRedirectResult(): Promise<FirebaseWebUser | null>;
  currentUser(): FirebaseWebUser | null;
  sendEmailVerification(user: FirebaseWebUser): Promise<void>;
  sendPasswordReset(email: string): Promise<void>;
  signOut(): Promise<void>;
};

type FirebaseClientConfig = {
  apiKey: string;
  authDomain: string;
  projectId: string;
  appId: string;
  messagingSenderId: string;
};

type FirebasePublicEnvironmentKey =
  | "NEXT_PUBLIC_FIREBASE_API_KEY"
  | "NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN"
  | "NEXT_PUBLIC_FIREBASE_PROJECT_ID"
  | "NEXT_PUBLIC_FIREBASE_APP_ID"
  | "NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID";

type FirebasePublicEnvironment = Partial<
  Record<FirebasePublicEnvironmentKey, string>
>;

export type FirebaseBrowserOrigin = {
  protocol: string;
  hostname: string;
};

// Next.js only exposes public client environment variables when they are read
// directly. Do not replace these with dynamic `process.env[name]` access.
export const firebasePublicEnvironment: FirebasePublicEnvironment = {
  NEXT_PUBLIC_FIREBASE_API_KEY: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN:
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  NEXT_PUBLIC_FIREBASE_APP_ID: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID:
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
};

let initializedAuth: Auth | undefined;

export function getFirebaseClientConfig(
  environment: FirebasePublicEnvironment = firebasePublicEnvironment,
): FirebaseClientConfig {
  return {
    apiKey: requirePublicFirebaseValue(environment, "NEXT_PUBLIC_FIREBASE_API_KEY"),
    authDomain: requirePublicFirebaseValue(
      environment,
      "NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN",
    ),
    projectId: requirePublicFirebaseValue(
      environment,
      "NEXT_PUBLIC_FIREBASE_PROJECT_ID",
    ),
    appId: requirePublicFirebaseValue(environment, "NEXT_PUBLIC_FIREBASE_APP_ID"),
    messagingSenderId: requirePublicFirebaseValue(
      environment,
      "NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID",
    ),
  };
}

export function createFirebaseWebAuthGateway(): FirebaseWebAuthGateway {
  return {
    async createUserWithEmail(email, password) {
      return (await createUserWithEmailAndPassword(getFirebaseAuthSync(), email, password))
        .user;
    },
    async signInWithEmail(email, password) {
      return (await signInWithEmailAndPassword(getFirebaseAuthSync(), email, password))
        .user;
    },
    signInWithGoogle() {
      const origin = currentBrowserOrigin();
      return signInWithGoogleForOrigin(
        getFirebaseAuthSync(origin),
        new GoogleAuthProvider(),
        origin,
      );
    },
    async getGoogleRedirectResult() {
      return (await getRedirectResult(getFirebaseAuthSync()))?.user ?? null;
    },
    currentUser() {
      return initializedAuth?.currentUser ?? null;
    },
    async sendEmailVerification(user) {
      await sendEmailVerification(user as User);
    },
    async sendPasswordReset(email) {
      await sendPasswordResetEmail(getFirebaseAuthSync(), email);
    },
    async signOut() {
      await signOut(getFirebaseAuthSync());
    },
  };
}

export function isLocalHttpOrigin(origin: FirebaseBrowserOrigin): boolean {
  return (
    origin.protocol === "http:" &&
    (origin.hostname === "localhost" || origin.hostname === "127.0.0.1")
  );
}

export function canUseSameOriginGoogleRedirect(
  origin: FirebaseBrowserOrigin,
  authDomain: string | undefined,
): boolean {
  const normalizedAuthDomain = authDomain?.trim().toLowerCase();
  return (
    origin.protocol === "https:" &&
    Boolean(normalizedAuthDomain) &&
    normalizedAuthDomain === origin.hostname.toLowerCase()
  );
}

export function shouldUseGooglePopup(
  _origin: FirebaseBrowserOrigin,
  _authDomain?: string,
): boolean {
  // Modern browsers partition third-party storage, which breaks cross-origin
  // signInWithRedirect flows silently. Popup sign-in is always primary on web.
  return true;
}

export function resolveFirebaseAuthDomain(
  environment: FirebasePublicEnvironment,
  origin: FirebaseBrowserOrigin,
): string {
  const projectId = requirePublicFirebaseValue(
    environment,
    "NEXT_PUBLIC_FIREBASE_PROJECT_ID",
  );
  if (isLocalHttpOrigin(origin)) return `${projectId}.firebaseapp.com`;
  return requirePublicFirebaseValue(
    environment,
    "NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN",
  );
}

/**
 * Local test runs point sign-in at the Firebase Auth emulator. Production
 * builds never set the URL; if one did, refuse it unless both the page and the
 * emulator are on this machine.
 */
export function resolveAuthEmulatorUrl(
  url: string | undefined,
  origin: FirebaseBrowserOrigin,
): string | null {
  if (!url?.trim()) return null;
  const isLoopback = (hostname: string) =>
    hostname === "localhost" || hostname === "127.0.0.1";
  if (!isLoopback(origin.hostname) || !isLoopback(new URL(url).hostname)) {
    throw new Error("The Firebase Auth emulator is only allowed on localhost.");
  }
  return url.trim();
}

/** Resolve local auth before validating the complete Firebase configuration. */
export function resolveFirebaseClientConfig(
  environment: FirebasePublicEnvironment,
  origin: FirebaseBrowserOrigin,
): FirebaseClientConfig {
  return getFirebaseClientConfig({
    ...environment,
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: resolveFirebaseAuthDomain(environment, origin),
  });
}

export async function signInWithGoogleForOrigin(
  auth: Auth,
  provider: GoogleAuthProvider,
  origin: FirebaseBrowserOrigin,
): Promise<FirebaseWebUser | null> {
  try {
    return (await signInWithPopup(auth, provider)).user;
  } catch (error) {
    if (
      isPopupBlockedError(error) &&
      canUseSameOriginGoogleRedirect(origin, auth.config?.authDomain)
    ) {
      await signInWithRedirect(auth, provider);
      return null;
    }
    throw error;
  }
}

function getFirebaseAuthSync(
  origin: FirebaseBrowserOrigin = currentBrowserOrigin(),
): Auth {
  if (initializedAuth) return initializedAuth;

  const config = resolveFirebaseClientConfig(firebasePublicEnvironment, origin);
  const app = getApps().length > 0 ? getApp() : initializeApp(config);
  let auth: Auth;
  try {
    auth = initializeAuth(app, {
      persistence: inMemoryPersistence,
      popupRedirectResolver: browserPopupRedirectResolver,
    });
  } catch (error) {
    if (!isAlreadyInitializedError(error)) throw error;
    auth = getAuth(app);
    void setPersistence(auth, inMemoryPersistence);
  }
  const emulator = resolveAuthEmulatorUrl(
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_URL,
    origin,
  );
  if (emulator) connectAuthEmulator(auth, emulator, { disableWarnings: true });
  initializedAuth = auth;
  return auth;
}

function isPopupBlockedError(error: unknown): boolean {
  return (
    !!error &&
    typeof error === "object" &&
    "code" in error &&
    (error as { code?: unknown }).code === "auth/popup-blocked"
  );
}

function isAlreadyInitializedError(error: unknown): boolean {
  return (
    !!error &&
    typeof error === "object" &&
    "code" in error &&
    (error as { code?: unknown }).code === "auth/already-initialized"
  );
}

function currentBrowserOrigin(): FirebaseBrowserOrigin {
  return {
    protocol: window.location.protocol,
    hostname: window.location.hostname,
  };
}

function requirePublicFirebaseValue(
  environment: FirebasePublicEnvironment,
  name: FirebasePublicEnvironmentKey,
): string {
  const value = environment[name]?.trim();
  if (!value) throw new Error(`${name} must be configured.`);
  return value;
}
