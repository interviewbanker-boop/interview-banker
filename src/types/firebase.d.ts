// Type stubs for Firebase packages — allows TypeScript to compile
// without the packages installed. Remove after running: npm install firebase firebase-admin

declare module "firebase/app" {
  export function initializeApp(config: Record<string, string | undefined>): unknown;
  export function getApps(): unknown[];
}
declare module "firebase/auth" {
  export function getAuth(app?: unknown): unknown;
  export class GoogleAuthProvider { constructor(); }
  export class GithubAuthProvider { constructor(); }
  export class EmailAuthProvider { static credential(email: string, password: string): unknown; }
  export function signInWithEmailAndPassword(auth: unknown, email: string, password: string): Promise<unknown>;
  export function createUserWithEmailAndPassword(auth: unknown, email: string, password: string): Promise<unknown>;
  export function signOut(auth: unknown): Promise<void>;
  export function sendPasswordResetEmail(auth: unknown, email: string): Promise<void>;
  export function sendEmailVerification(auth: unknown, user: unknown, actionCodeSettings?: unknown): Promise<void>;
  export function applyActionCode(auth: unknown, oobCode: string): Promise<void>;
  export function fetchSignInMethodsForEmail(auth: unknown, email: string): Promise<string[]>;
  export function onAuthStateChanged(auth: unknown, cb: (user: unknown) => void): () => void;
  export function signInWithPopup(auth: unknown, provider: unknown): Promise<unknown>;
  export function reauthenticateWithCredential(user: unknown, credential: unknown): Promise<unknown>;
  export function updatePassword(user: unknown, newPassword: string): Promise<void>;
}
declare module "firebase/firestore" {
  export function getFirestore(app?: unknown): unknown;
  export function doc(db: unknown, ...path: string[]): unknown;
  export function getDoc(ref: unknown): Promise<{ exists(): boolean; data(): Record<string, unknown>; id: string }>;
  export function setDoc(ref: unknown, data: Record<string, unknown>): Promise<void>;
  export function updateDoc(ref: unknown, data: Record<string, unknown>): Promise<void>;
  export function collection(db: unknown, ...path: string[]): unknown;
  export function addDoc(ref: unknown, data: Record<string, unknown>): Promise<unknown>;
  export function query(...args: unknown[]): unknown;
  export function where(field: string, op: string, value: unknown): unknown;
  export function getDocs(query: unknown): Promise<{ docs: { id: string; data(): Record<string, unknown> }[] }>;
  export function orderBy(field: string, dir?: string): unknown;
  export function limit(n: number): unknown;
  export function serverTimestamp(): unknown;
}
declare module "firebase-admin" {
  export function initializeApp(opts?: Record<string, unknown>): unknown;
  export const credential: { cert(opts: Record<string, string>): unknown };
  export function auth(): unknown;
  export function firestore(): unknown;
  export function storage(): unknown;
  export namespace firestore {
    export class FieldValue { static increment(n: number): unknown; }
  }
}
declare module "firebase-admin/app" {
  export function initializeApp(opts?: Record<string, unknown>): unknown;
  export function getApps(): unknown[];
  export function cert(opts: Record<string, string>): unknown;
  export type App = unknown;
}
declare module "firebase-admin/auth" {
  export function getAuth(app?: unknown): {
    verifyIdToken(token: string): Promise<{ uid: string; email?: string; email_verified?: boolean }>;
    getUser(uid: string): Promise<{ uid: string; email?: string; emailVerified?: boolean; displayName?: string; photoURL?: string }>;
    generateEmailVerificationLink(email: string, actionCodeSettings?: { url: string; handleCodeInApp?: boolean }): Promise<string>;
    createCustomToken(uid: string): Promise<string>;
    setCustomUserClaims(uid: string, claims: Record<string, unknown>): Promise<void>;
  };
}
declare module "firebase-admin/firestore" {
  export function getFirestore(app?: unknown): unknown;
}
declare module "firebase-admin/storage" {
  export function getStorage(app?: unknown): unknown;
}
declare module "firebase-functions" {
  export const https: { onCall(fn: CallableFunction): unknown };
  export const auth: { user(): { onCreate(fn: CallableFunction): unknown; onDelete(fn: CallableFunction): unknown } };
  export const firestore: { document(path: string): { onCreate(fn: CallableFunction): unknown } };
  export const logger: { info(...args: unknown[]): void; error(...args: unknown[]): void; warn(...args: unknown[]): void };
  export class HttpsError extends Error { constructor(code: string, message: string); }
}
