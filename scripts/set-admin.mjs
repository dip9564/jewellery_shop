/**
 * Trusted server-side script to grant administrator permissions to a Firebase Auth user.
 *
 * Prerequisites:
 *   npm install firebase-admin
 *   Download a Firebase Service Account JSON key (DO NOT commit it to git).
 *
 * Usage:
 *   GOOGLE_APPLICATION_CREDENTIALS=./service-account.json node scripts/set-admin.mjs admin@example.com
 */

import { initializeApp, applicationDefault } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

const email = process.argv[2];

if (!email) {
  console.error("Usage: node scripts/set-admin.mjs <admin-user-email>");
  process.exit(1);
}

initializeApp({
  credential: applicationDefault(),
});

const auth = getAuth();
const db = getFirestore();

async function grantAdmin() {
  const user = await auth.getUserByEmail(email);
  await auth.setCustomUserClaims(user.uid, { admin: true });
  await db.collection("adminUsers").doc(user.uid).set(
    {
      email: user.email,
      active: true,
      role: "owner",
      updatedAt: Date.now(),
    },
    { merge: true }
  );
  console.log(`Granted admin access to ${user.email} (UID: ${user.uid}).`);
  console.log("The user must sign out and sign back in for token claims to refresh.");
}

grantAdmin().catch((err) => {
  console.error("Failed to grant admin access:", err);
  process.exit(1);
});
