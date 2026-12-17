/**
 * The only place that talks to Firebase Auth.
 * Real mode: Firebase JS SDK (project zolie-ce801), loaded lazily in the browser.
 * Demo mode: a simulated account kept in localStorage, so every screen still works offline.
 *
 * Firebase failures are turned into ApiError so the UI shows one kind of error everywhere.
 */
import type { Auth, User } from "firebase/auth"

import { FIREBASE_CONFIG, USE_MOCKS } from "@/lib/api/config"
import { ApiError } from "@/lib/api/errors"

export interface AuthAccount {
  uid: string
  email: string | null
  emailVerified: boolean
  /** "password", "google.com", "phone", "custom" */
  providers: string[]
  displayName: string | null
  photoURL: string | null
}

export interface AuthClient {
  /** Resolves once the persisted session (if any) has been restored. */
  ready(): Promise<void>
  current(): AuthAccount | null
  onChange(cb: (account: AuthAccount | null) => void): () => void
  getIdToken(forceRefresh?: boolean): Promise<string | null>
  signInWithCustomToken(token: string, remember?: boolean): Promise<AuthAccount>
  signUpWithEmail(email: string, password: string): Promise<AuthAccount>
  signInWithGoogle(): Promise<AuthAccount | null>
  /** Re-read the account from Firebase (e.g. after the email was verified). */
  reload(): Promise<AuthAccount | null>
  /** Check the current password (needed before sensitive changes). */
  reauthenticate(password: string): Promise<void>
  updatePassword(newPassword: string): Promise<void>
  signOut(): Promise<void>
}

// ── Firebase error → ApiError ──────────────────────────────────────
function fromFirebase(e: unknown): ApiError {
  const code = (e as { code?: string })?.code ?? ""
  const map: Record<string, [number, ApiError["code"], string]> = {
    "auth/email-already-in-use": [409, "EMAIL_TAKEN", "This email already has an account."],
    "auth/invalid-email": [400, "VALIDATION_FAILED", "Enter a valid email address."],
    "auth/weak-password": [400, "VALIDATION_FAILED", "Use at least 8 characters."],
    "auth/wrong-password": [401, "INVALID_CREDENTIALS", "Wrong username, email or password."],
    "auth/invalid-credential": [401, "INVALID_CREDENTIALS", "Wrong username, email or password."],
    "auth/user-not-found": [401, "INVALID_CREDENTIALS", "Wrong username, email or password."],
    "auth/too-many-requests": [429, "RATE_LIMITED", "Too many tries. Try again later."],
    "auth/network-request-failed": [0, "NETWORK_ERROR", "You seem to be offline."],
    "auth/user-disabled": [403, "ACCOUNT_SUSPENDED", "This account is disabled."],
    "auth/user-token-expired": [401, "SESSION_ENDED", "Your session ended. Log in again."],
    "auth/requires-recent-login": [401, "SESSION_ENDED", "Log in again to continue."],
    "auth/invalid-custom-token": [401, "LOGIN_UNAVAILABLE", "Logging in isn’t available right now."],
    "auth/popup-blocked": [400, "VALIDATION_FAILED", "Allow pop-ups for this site to continue with Google."],
    "auth/operation-not-allowed": [503, "LOGIN_UNAVAILABLE", "This sign-in method isn’t available right now."],
    "auth/unauthorized-domain": [503, "LOGIN_UNAVAILABLE", "Google sign-in isn’t enabled for this website yet."],
  }
  const hit = map[code]
  if (hit) return new ApiError(hit[0], hit[1], hit[2])
  return new ApiError(500, "INTERNAL_ERROR", "Something went wrong. Try again.")
}

const POPUP_CANCELLED = new Set(["auth/popup-closed-by-user", "auth/cancelled-popup-request"])

function toAccount(u: User | null): AuthAccount | null {
  if (!u) return null
  return {
    uid: u.uid,
    email: u.email,
    emailVerified: u.emailVerified,
    providers: u.providerData.map((p) => p.providerId).concat(u.providerData.length ? [] : ["custom"]),
    displayName: u.displayName,
    photoURL: u.photoURL,
  }
}

// ── Firebase implementation ────────────────────────────────────────
let authPromise: Promise<{ auth: Auth; mod: typeof import("firebase/auth") }> | null = null

function loadFirebase() {
  if (!authPromise) {
    authPromise = (async () => {
      const [{ initializeApp, getApps, getApp }, mod] = await Promise.all([
        import("firebase/app"),
        import("firebase/auth"),
      ])
      const app = getApps().length ? getApp() : initializeApp(FIREBASE_CONFIG)
      const auth = mod.getAuth(app)
      return { auth, mod }
    })()
  }
  return authPromise
}

function firebaseClient(): AuthClient {
  return {
    async ready() {
      const { auth } = await loadFirebase()
      await auth.authStateReady()
      cachedAccount = toAccount(auth.currentUser)
    },
    current() {
      // Only meaningful after ready(); the provider never calls it earlier.
      return cachedAccount
    },
    onChange(cb) {
      let unsub: (() => void) | null = null
      let cancelled = false
      void loadFirebase().then(({ auth, mod }) => {
        if (cancelled) return
        // onIdTokenChanged also fires when the email gets verified and the token refreshes
        unsub = mod.onIdTokenChanged(auth, (u) => {
          cachedAccount = toAccount(u)
          cb(cachedAccount)
        })
      })
      return () => {
        cancelled = true
        unsub?.()
      }
    },
    async getIdToken(forceRefresh = false) {
      const { auth } = await loadFirebase()
      await auth.authStateReady()
      const user = auth.currentUser
      if (!user) return null
      try {
        return await user.getIdToken(forceRefresh)
      } catch (e) {
        throw fromFirebase(e)
      }
    },
    async signInWithCustomToken(token, remember = true) {
      const { auth, mod } = await loadFirebase()
      try {
        await mod.setPersistence(auth, remember ? mod.indexedDBLocalPersistence : mod.browserSessionPersistence)
        const cred = await mod.signInWithCustomToken(auth, token)
        return (cachedAccount = toAccount(cred.user)!)
      } catch (e) {
        throw fromFirebase(e)
      }
    },
    async signUpWithEmail(email, password) {
      const { auth, mod } = await loadFirebase()
      try {
        await mod.setPersistence(auth, mod.indexedDBLocalPersistence)
        const cred = await mod.createUserWithEmailAndPassword(auth, email, password)
        return (cachedAccount = toAccount(cred.user)!)
      } catch (e) {
        throw fromFirebase(e)
      }
    },
    async signInWithGoogle() {
      const { auth, mod } = await loadFirebase()
      try {
        await mod.setPersistence(auth, mod.indexedDBLocalPersistence)
        const provider = new mod.GoogleAuthProvider()
        provider.setCustomParameters({ prompt: "select_account" })
        const cred = await mod.signInWithPopup(auth, provider)
        return (cachedAccount = toAccount(cred.user))
      } catch (e) {
        if (POPUP_CANCELLED.has((e as { code?: string })?.code ?? "")) return null
        throw fromFirebase(e)
      }
    },
    async reload() {
      const { auth } = await loadFirebase()
      const user = auth.currentUser
      if (!user) return null
      try {
        await user.reload()
        await user.getIdToken(true)
      } catch (e) {
        throw fromFirebase(e)
      }
      return (cachedAccount = toAccount(auth.currentUser))
    },
    async reauthenticate(password) {
      const { auth, mod } = await loadFirebase()
      const user = auth.currentUser
      if (!user?.email) throw new ApiError(400, "VALIDATION_FAILED", "This account has no password.")
      try {
        await mod.reauthenticateWithCredential(user, mod.EmailAuthProvider.credential(user.email, password))
      } catch (e) {
        throw fromFirebase(e)
      }
    },
    async updatePassword(newPassword) {
      const { auth, mod } = await loadFirebase()
      const user = auth.currentUser
      if (!user) throw new ApiError(401, "SESSION_ENDED", "Log in again to continue.")
      try {
        await mod.updatePassword(user, newPassword)
      } catch (e) {
        throw fromFirebase(e)
      }
    },
    async signOut() {
      const { auth, mod } = await loadFirebase()
      cachedAccount = null
      await mod.signOut(auth)
    },
  }
}

let cachedAccount: AuthAccount | null = null

// ── Demo implementation ────────────────────────────────────────────
const DEMO_KEY = "zolie-demo-auth"
const DEMO_ACCOUNT: AuthAccount = {
  uid: "demo-sreypich",
  email: "sreypich.k@gmail.com",
  emailVerified: true,
  providers: ["password"],
  displayName: "Sreypich Kim",
  photoURL: null,
}

function demoClient(): AuthClient {
  const listeners = new Set<(a: AuthAccount | null) => void>()
  const read = (): AuthAccount | null => {
    try {
      return localStorage.getItem(DEMO_KEY) === "out" ? null : DEMO_ACCOUNT
    } catch {
      return DEMO_ACCOUNT
    }
  }
  const write = (signedIn: boolean) => {
    try {
      localStorage.setItem(DEMO_KEY, signedIn ? "in" : "out")
    } catch {}
    const a = signedIn ? DEMO_ACCOUNT : null
    listeners.forEach((l) => l(a))
    return a
  }
  const wait = () => new Promise((r) => setTimeout(r, 300))
  return {
    ready: async () => {},
    current: read,
    onChange(cb) {
      listeners.add(cb)
      cb(read())
      return () => listeners.delete(cb)
    },
    getIdToken: async () => (read() ? "demo-token" : null),
    signInWithCustomToken: async () => (await wait(), write(true)!),
    signUpWithEmail: async () => (await wait(), write(true)!),
    signInWithGoogle: async () => (await wait(), write(true)),
    reload: async () => read(),
    reauthenticate: async (password) => {
      await wait()
      if (!password) throw new ApiError(401, "INVALID_CREDENTIALS", "Wrong username, email or password.")
    },
    updatePassword: async () => void (await wait()),
    signOut: async () => void write(false),
  }
}

let client: AuthClient | null = null

export function authClient(): AuthClient {
  if (!client) client = USE_MOCKS ? demoClient() : firebaseClient()
  return client
}
