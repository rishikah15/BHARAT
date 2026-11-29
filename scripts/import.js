// Run locally only. Needs serviceAccountKey.json (never commit it).
import admin from "firebase-admin";
import fs from "fs";

const file = process.argv[2];
if (!file) { console.error("Usage: node scripts/import.js <file.json>"); process.exit(1); }
if (!fs.existsSync("serviceAccountKey.json")) { console.error("Missing serviceAccountKey.json in project root."); process.exit(1); }

admin.initializeApp({ credential: admin.credential.cert(JSON.parse(fs.readFileSync("serviceAccountKey.json", "utf8"))) });
const db = admin.firestore();
const records = JSON.parse(fs.readFileSync(file, "utf8"));
const required = ["id","title","slug","description","stateId","districtId","coordinates"];
const seen = new Set(); let ok = 0; const failures = [];

for (const r of records) {
  const missing = required.filter(k => !r[k]);
  if (missing.length) { failures.push(`${r.id || "?"}: missing ${missing.join(", ")}`); continue; }
  const c = r.coordinates;
  if (seen.has(r.id)) { failures.push(`${r.id}: duplicate id in file`); continue; }
  if (typeof c.latitude !== "number" || typeof c.longitude !== "number" || Math.abs(c.latitude) > 90 || Math.abs(c.longitude) > 180) { failures.push(`${r.id}: invalid coordinates`); continue; }
  seen.add(r.id);
  const { id, ...data } = r;
  if (Array.isArray(data.images) && data.images.length === 0) delete data.images; // keep photos added later
  await db.collection("heritage").doc(id).set({ ...data, createdAt: admin.firestore.FieldValue.serverTimestamp(), updatedAt: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });
  ok++;
}
console.log(`Imported: ${ok}  Failed: ${failures.length}`);
failures.forEach(f => console.log(" -", f));
