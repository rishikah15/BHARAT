// Gives (or removes) administrator access for an existing Firebase user. Run locally only.
// Usage: node scripts/set-admin.js you@example.com          (grant)
//        node scripts/set-admin.js you@example.com --remove (revoke)
import admin from "firebase-admin";
import fs from "fs";

const email = process.argv[2], remove = process.argv.includes("--remove");
if (!email) { console.error("Usage: node scripts/set-admin.js <email> [--remove]"); process.exitCode = 1; }
else if (!fs.existsSync("serviceAccountKey.json")) { console.error("Missing serviceAccountKey.json in project root."); process.exitCode = 1; }
else {
  admin.initializeApp({ credential: admin.credential.cert(JSON.parse(fs.readFileSync("serviceAccountKey.json", "utf8"))) });
  try {
    const user = await admin.auth().getUserByEmail(email);
    await admin.auth().setCustomUserClaims(user.uid, { admin: !remove });
    console.log((remove ? "Removed admin access from " : "Admin access granted to ") + email + ".\nThe person must sign out and sign in again for this to take effect.");
  } catch (e) {
    console.error("Failed: " + e.message + "\nCreate the user first in Firebase Console > Authentication > Users > Add user.");
    process.exitCode = 1;
  }
}
