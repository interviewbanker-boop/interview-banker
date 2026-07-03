// ============================================================
// InterviewBanker — Photo Upload Service (Firebase Storage)
// Graceful fallback to base64 localStorage if unavailable.
// ============================================================

const MAX_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const ALLOWED_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp", ".gif"];

export interface UploadResult {
  url: string;
  path: string;
  source: "firebase-storage" | "local-base64";
}

/**
 * Validate a file before upload. Returns error string or null if valid.
 */
export function validatePhoto(file: File): string | null {
  if (!file) return "No file selected";

  // Check type
  const ext = "." + file.name.split(".").pop()?.toLowerCase();
  if (!ALLOWED_TYPES.includes(file.type) && !ALLOWED_EXTENSIONS.includes(ext)) {
    return `Invalid file type. Allowed: ${ALLOWED_EXTENSIONS.join(", ")}`;
  }

  // Check size
  if (file.size > MAX_SIZE) {
    return `File too large (${(file.size / 1024 / 1024).toFixed(1)}MB). Maximum: 5MB`;
  }

  return null;
}

/**
 * Upload a photo file. Tries Firebase Storage first, falls back to localStorage base64.
 * Returns the URL and the storage source.
 */
export async function uploadProfilePhoto(
  file: File,
  uid: string
): Promise<UploadResult> {
  // Try Firebase Storage first
  try {
    const { firebase, ensureFirebase } = await import("@/lib/firebase");
    const ok = await ensureFirebase();
    if (ok) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const app = firebase.app as any;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const mods = firebase.modules as any;
      if (!mods?.getStorage || !app) throw new Error("Firebase Storage not available");
      const { getStorage, ref, uploadBytes, getDownloadURL } = await import("firebase/storage");
      const storage = getStorage(app);
      const ext = file.name.split(".").pop() || "jpg";
      const path = `avatars/${uid}.${ext}`;
      const storageRef = ref(storage, path);
      const snapshot = await uploadBytes(storageRef, file);
      const url = await getDownloadURL(snapshot.ref);
      return { url, path, source: "firebase-storage" };
    }
  } catch (e) {
    console.warn("Firebase Storage upload failed, falling back to base64:", e instanceof Error ? e.message : e);
  }

  // Fallback: base64 in localStorage
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const url = reader.result as string;
      // Store in localStorage so it survives page reloads
      try { localStorage.setItem("ib_user_avatar", url); } catch {}
      resolve({ url, path: `local:${uid}`, source: "local-base64" });
    };
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

/**
 * Delete the user's previous photo from Firebase Storage.
 * Only called when uploading a new photo. Silently ignores errors.
 */
export async function deleteOldPhoto(oldPath: string | undefined): Promise<void> {
  if (!oldPath || !oldPath.startsWith("avatars/")) return;
  try {
    const { firebase, ensureFirebase } = await import("@/lib/firebase");
    const ok = await ensureFirebase();
    if (!ok) return;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const app = firebase.app as any;
    const { getStorage, ref, deleteObject } = await import("firebase/storage");
    const storage = getStorage(app);
    await deleteObject(ref(storage, oldPath));
  } catch { /* old photo may not exist — ignore */ }
}

/**
 * Load photo URL from localStorage cache (survives FB Storage latency).
 */
export function getCachedPhotoUrl(): string | null {
  try {
    return localStorage.getItem("ib_user_avatar") || null;
  } catch { return null; }
}
