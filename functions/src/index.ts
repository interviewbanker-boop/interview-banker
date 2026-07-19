// ============================================================
// InterviewBanker — Firebase Cloud Functions
// Server-side business logic triggered by Firestore, Auth, HTTP
// ============================================================

import * as functions from "firebase-functions";
import * as admin from "firebase-admin";

admin.initializeApp();

const db = admin.firestore();
const auth = admin.auth();

// ---- Auth Triggers ----

/**
 * onUserCreated — Creates a Firestore user document when a new
 * Firebase Auth user signs up for the first time.
 */
export const onUserCreated = functions.auth.user().onCreate(async (user) => {
  const userDoc = {
    uid: user.uid,
    email: user.email || null,
    displayName: user.displayName || user.email?.split("@")[0] || "用户",
    photoURL: user.photoURL || null,
    isGuest: false,
    isPremium: false,
    role: "user",
    createdAt: new Date().toISOString(),
    subscriptionTier: "free",
    totalInterviews: 0,
    totalExams: 0,
    totalApplications: 0,
    inviteCode: generateInviteCode(user.uid),
  };

  // Use merge to preserve any fields the client already wrote (username, country, etc.)
  await db.collection("users").doc(user.uid).set(userDoc, { merge: true });
  functions.logger.info("User profile created:", user.uid);
});

/**
 * onUserDeleted — Cleans up user data when account is deleted.
 */
export const onUserDeleted = functions.auth.user().onDelete(async (user) => {
  // Delete user document
  await db.collection("users").doc(user.uid).delete();

  // Delete subcollections
  const subCollections = ["interviews", "exams", "applications", "selfTests", "invites"];
  for (const sub of subCollections) {
    await deleteCollection(db, `users/${user.uid}/${sub}`, 100);
  }

  functions.logger.info("User data cleaned up:", user.uid);
});

// ---- Firestore Triggers ----

/**
 * onInviteCreated — Sends invitation email when a new invite is created.
 */
export const onInviteCreated = functions.firestore
  .document("users/{userId}/invites/{inviteId}")
  .onCreate(async (snap, context) => {
    const invite = snap.data();
    if (!invite?.email) return;

    try {
      const sgMail = await import("@sendgrid/mail");
      sgMail.setApiKey(process.env.SENDGRID_API_KEY || "");

      const inviterDoc = await db.collection("users").doc(context.params.userId).get();
      const inviterName = inviterDoc.data()?.displayName || "你的朋友";

      await sgMail.send({
        to: invite.email,
        from: process.env.SENDGRID_FROM_EMAIL || process.env.SUPPORT_EMAIL || "interviewbanker@gmail.com",
        subject: `${inviterName} 邀请你加入 InterviewBanker`,
        html: `
          <h2>${inviterName} 邀请你加入 InterviewBanker</h2>
          <p>使用邀请码 <strong>${invite.inviteCode || ""}</strong> 注册即可获得 7 天免费高级会员。</p>
          <a href="https://interviewbanker.com/auth/signup?invite=${invite.inviteCode || ""}">
            立即注册 →
          </a>
        `,
      });

      await snap.ref.update({ emailSent: true, emailSentAt: new Date().toISOString() });
      functions.logger.info("Invite email sent to:", invite.email);
    } catch (error) {
      functions.logger.error("Failed to send invite email:", error);
    }
  });

/**
 * onUserStatsUpdate — Updates leaderboard when interview/exam results change.
 */
export const onInterviewCompleted = functions.firestore
  .document("users/{userId}/interviews/{interviewId}")
  .onCreate(async (snap) => {
    const data = snap.data();
    if (!data?.score) return;

    // Update user stats
    const userRef = db.collection("users").doc(snap.ref.parent.parent?.id || "");
    await userRef.update({
      totalInterviews: admin.firestore.FieldValue.increment(1),
      lastInterviewAt: new Date().toISOString(),
    });

    // Update leaderboard
    if (data.score >= 70) {
      await db.collection("leaderboard").add({
        userId: userRef.id,
        userName: data.userName || "匿名用户",
        score: data.score,
        type: "interview",
        company: data.company || "",
        createdAt: new Date().toISOString(),
      });
    }
  });

// ---- HTTP Functions ----

/**
 * generateInviteCode — HTTP callable function to create new invite codes.
 */
export const generateInviteCodeHandler = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError("unauthenticated", "Must be signed in");
  }

  const userId = context.auth.uid;
  const code = generateInviteCode(userId);

  await db.collection("users").doc(userId).update({ inviteCode: code });

  return { code };
});

// ---- Helpers ----

function generateInviteCode(uid: string): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 8; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

async function deleteCollection(
  firestore: admin.firestore.Firestore,
  collectionPath: string,
  batchSize: number
): Promise<void> {
  const collectionRef = firestore.collection(collectionPath);
  const query = collectionRef.orderBy("__name__").limit(batchSize);

  return new Promise((resolve, reject) => {
    deleteQueryBatch(firestore, query, resolve).catch(reject);
  });
}

async function deleteQueryBatch(
  firestore: admin.firestore.Firestore,
  query: admin.firestore.Query,
  resolve: () => void
): Promise<void> {
  const snapshot = await query.get();
  if (snapshot.size === 0) {
    resolve();
    return;
  }

  const batch = firestore.batch();
  snapshot.docs.forEach((doc) => batch.delete(doc.ref));
  await batch.commit();

  // Recurse
  process.nextTick(() => {
    deleteQueryBatch(firestore, query, resolve);
  });
}
