// Adds a Wikimedia Commons photo to a heritage record in Firestore.
// Usage: node scripts/add-photo.js <record-id> "<Commons file name>" ["caption"] [--licence=CODE]
// The photographer and licence are read from Commons. Only CC BY, CC BY-SA, CC0,
// Free Art License and public domain photos are accepted.
// If a photo is dual-licensed and Commons reports another licence first, check the
// photo's Commons page yourself, then add --licence=FAL (or CC-BY-SA, CC-BY, CC0, PD).
import admin from "firebase-admin";
import fs from "fs";

const OK = /^(CC BY|CC BY-SA|CC0|Public domain|PD|FAL|Free Art License)/i;
const CODES = { "FAL": "Free Art License", "CC-BY-SA": "CC BY-SA", "CC-BY": "CC BY", "CC0": "CC0", "PD": "Public domain" };
const strip = h => String(h || "").replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();

function fail(msg) { console.error(msg); process.exitCode = 1; }

async function main() {
  const args = process.argv.slice(2);
  const flag = args.find(a => a.startsWith("--licence="));
  const code = flag ? flag.slice(10).trim().toUpperCase() : "";
  const [id, file, ...captionParts] = args.filter(a => a !== flag);

  if (!id || !file) return fail('Usage: node scripts/add-photo.js <record-id> "<Commons file name>" ["caption"] [--licence=FAL]');
  if (code && !CODES[code]) return fail("Unknown licence code. Use one of: " + Object.keys(CODES).join(", "));
  if (!fs.existsSync("serviceAccountKey.json")) return fail("Missing serviceAccountKey.json in project root.");

  const name = file.replace(/^File:/i, "").trim().replace(/ /g, "_");
  const api = "https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2&prop=imageinfo&iiprop=extmetadata&titles=" + encodeURIComponent("File:" + name);

  let page;
  try {
    const res = await fetch(api, { headers: { "User-Agent": "BHARAT-heritage-portal/0.1 (educational project)" } });
    if (!res.ok) throw new Error("HTTP " + res.status);
    page = (await res.json()).query?.pages?.[0];
  } catch (e) {
    return fail("Could not reach Wikimedia Commons: " + e.message);
  }

  const meta = page?.imageinfo?.[0]?.extmetadata;
  if (!meta) return fail("File not found on Commons: " + name + "\nCheck the spelling. Copy the title shown on the Commons file page.");

  let licence = strip(meta.LicenseShortName?.value);
  const credit = strip(meta.Artist?.value) || "Unknown";

  if (code) {
    licence = CODES[code] + " (chosen by you; photo may be dual-licensed)";
  } else if (!OK.test(licence)) {
    const alt = [meta.UsageTerms?.value, meta.Permission?.value].map(strip).join(" ");
    if (/Free Art License/i.test(alt)) licence = "Free Art License (dual-licensed)";
    else if (/Creative Commons Attribution-Share ?Alike|CC BY-SA/i.test(alt)) licence = "CC BY-SA (dual-licensed)";
  }
  if (!OK.test(licence)) {
    return fail('Refused: Commons reports the licence as "' + (licence || "not stated") + '".\nIf the photo\'s Commons page lists the Free Art License or a CC licence as an option, add --licence=FAL (or CC-BY-SA, CC-BY, CC0, PD) to the command.');
  }

  const image = {
    url: "https://commons.wikimedia.org/wiki/Special:FilePath/" + encodeURIComponent(name) + "?width=1000",
    caption: captionParts.join(" ") || strip(meta.ImageDescription?.value).slice(0, 140),
    credit: credit + " / Wikimedia Commons",
    license: licence.replace(/ \(chosen by you.*\)$/, "").replace(/ \(dual-licensed\)$/, ""),
    sourceUrl: "https://commons.wikimedia.org/wiki/File:" + encodeURIComponent(name)
  };

  admin.initializeApp({ credential: admin.credential.cert(JSON.parse(fs.readFileSync("serviceAccountKey.json", "utf8"))) });
  const ref = admin.firestore().collection("heritage").doc(id);
  if (!(await ref.get()).exists) return fail('No record with id "' + id + '". Check the id in data/sample-heritage.json.');

  await ref.update({ images: admin.firestore.FieldValue.arrayUnion(image), updatedAt: admin.firestore.FieldValue.serverTimestamp() });
  console.log("Added photo to " + id + "\n  Photographer: " + image.credit + "\n  Licence: " + image.license + "\n  Caption: " + (image.caption || "(none)"));
}

main().catch(e => fail("Error: " + e.message));
