'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const GS_PATH = path.join(ROOT, 'android/app/google-services.json');
const DEFAULT_SA_PATH = path.join(ROOT, 'scripts/seed-service-account.json');

const CATEGORIES = ['Marine', 'Logistics', 'Tourism', 'Research'];
const AREAS = ['Jakarta', 'Bali', 'Surabaya', 'Makassar'];
const SUBJECTS = [
  'Harbor berth window',
  'Cold chain slot',
  'Dive charter block',
  'Lab sample run',
  'Pilot dispatch',
  'Mangrove plot',
  'Resort permit pack',
  'Lane congestion note',
  'Sensor calibration',
  'Ferry safety drill',
  'Island hop catering',
  'Compliance walkthrough',
  'Buoy inspection',
  'Net-free signage',
  'Shuttle contract',
  'Reef supply leg',
  'Water baseline',
  'Customs liaison',
  'Tide gate review',
  'Cargo consolidation',
];
const SEED_COUNT = 52;

function buildSeedRows() {
  const rows = [];
  for (let i = 0; i < SEED_COUNT; i++) {
    const category = CATEGORIES[i % CATEGORIES.length];
    const area = AREAS[(i * 3 + Math.floor(i / 13)) % AREAS.length];
    const subject = SUBJECTS[i % SUBJECTS.length];
    const title = `${subject} — ${category} (${area}) #${i + 1}`;
    const daysAgo = i * 0.35 + (i % 5) * 0.12;
    rows.push([title, category, area, daysAgo]);
  }
  return rows;
}

function resolveServiceAccountPath() {
  const fromEnv =
    process.env.GOOGLE_APPLICATION_CREDENTIALS ||
    process.env.FIREBASE_SERVICE_ACCOUNT_PATH;
  if (fromEnv && fs.existsSync(fromEnv)) {
    return fromEnv;
  }
  if (fs.existsSync(DEFAULT_SA_PATH)) {
    return DEFAULT_SA_PATH;
  }
  return null;
}

async function seedWithAdmin(serviceAccountPath) {
  const admin = require('firebase-admin');
  const sa = JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8'));
  if (!admin.apps.length) {
    admin.initializeApp({
      credential: admin.credential.cert(sa),
    });
  }
  const adb = admin.firestore();
  const batch = adb.batch();
  const colRef = adb.collection('listings');
  const base = Date.now();
  const rows = buildSeedRows();

  for (let i = 0; i < rows.length; i++) {
    const [title, category, area, daysAgo] = rows[i];
    const msAgo = daysAgo * 86400000 + i * 90000;
    const ref = colRef.doc();
    batch.set(ref, {
      title,
      category,
      area,
      postedDate: admin.firestore.Timestamp.fromMillis(base - msAgo),
    });
  }

  await batch.commit();
  return rows.length;
}

async function main() {
  if (!fs.existsSync(GS_PATH)) {
    console.error('Missing', GS_PATH);
    process.exit(1);
  }

  const saPath = resolveServiceAccountPath();
  if (!saPath) {
    console.error(
      'Service account required. Add one of:\n' +
        `  - ${DEFAULT_SA_PATH}\n` +
        '  - GOOGLE_APPLICATION_CREDENTIALS pointing to a JSON key\n' +
        '  - FIREBASE_SERVICE_ACCOUNT_PATH pointing to a JSON key',
    );
    process.exit(1);
  }

  console.log('Seeding with Admin SDK…');
  const n = await seedWithAdmin(saPath);
  console.log(`Done. Wrote ${n} documents to "listings".`);
}

main().catch(err => {
  console.error(err.message || err);
  if (String(err?.message || '').includes('permission')) {
    console.error(
      'Permission denied: check the service account has Firestore write access.',
    );
  }
  process.exit(1);
});
