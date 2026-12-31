import { getApps, initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut, type Auth, type User } from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export const firebaseEnabled = Boolean(config.apiKey && config.authDomain && config.projectId && config.appId);

const app = () => getApps()[0] ?? initializeApp(config);
const auth = (): Auth => getAuth(app());

async function currentUser(): Promise<User | null> {
  if (!firebaseEnabled || typeof window === "undefined") return null;
  await auth().authStateReady();
  return auth().currentUser;
}

export interface CloudSession {
  db: Firestore;
  userId: string;
}

/** Resolves to null (local-only mode) until the reader signs in. */
export async function cloud(): Promise<CloudSession | null> {
  try {
    const user = await currentUser();
    return user ? { db: getFirestore(app()), userId: user.uid } : null;
  } catch (err) {
    console.warn("Firebase unavailable, using localStorage", err);
    return null;
  }
}

/** Proves to our API routes who is asking, so strangers cannot spend the Gemini quota. */
export async function authHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  const user = await currentUser().catch(() => null);
  if (user) headers.Authorization = `Bearer ${await user.getIdToken()}`;
  return headers;
}

export const watchUser = (fn: (user: User | null) => void): (() => void) =>
  firebaseEnabled ? onAuthStateChanged(auth(), fn) : () => {};

export const signIn = () => signInWithPopup(auth(), new GoogleAuthProvider());
export const logOut = () => signOut(auth());
