// Visitor counter. Prioritas: Firebase Realtime Database (permanen).
// Fallback: Upstash REST / Redis biasa kalau env Firebase belum diisi.
const admin = require('firebase-admin');
const { createClient } = require('redis');
const KEY = 'hanzpiw:visits';

let fbDb;
const getFirebase = () => {
  if (fbDb) return fbDb;
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  const dbUrl = process.env.FIREBASE_DATABASE_URL;
  if (!raw || !dbUrl) return null;
  const cred = JSON.parse(raw);
  if (cred.private_key) cred.private_key = cred.private_key.replace(/\\n/g, '\n');
  if (!admin.apps.length) {
    admin.initializeApp({ credential: admin.credential.cert(cred), databaseURL: dbUrl });
  }
  fbDb = admin.database();
  return fbDb;
};

const pick = (...suffixes) => {
  for (const s of suffixes) {
    const k = Object.keys(process.env).find((n) => n === s || n.endsWith('_' + s));
    if (k && process.env[k]) return process.env[k];
  }
};
let client;
const getClient = async (url) => {
  if (client && client.isOpen) return client;
  client = createClient({ url, socket: { connectTimeout: 5000, reconnectStrategy: false } });
  client.on('error', () => {});
  await client.connect();
  return client;
};

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const incr = req.method === 'POST';
  try {
    // 1) Firebase
    const db = getFirebase();
    if (db) {
      const ref = db.ref('stats/visits');
      if (incr) {
        const r = await ref.transaction((v) => (Number(v) || 0) + 1);
        return res.status(200).json({ count: Number(r.snapshot.val()) || 0 });
      }
      const snap = await ref.once('value');
      return res.status(200).json({ count: Number(snap.val()) || 0 });
    }
    // 2) Upstash REST
    const restUrl = pick('UPSTASH_REDIS_REST_URL', 'KV_REST_API_URL');
    const restToken = pick('UPSTASH_REDIS_REST_TOKEN', 'KV_REST_API_TOKEN');
    if (restUrl && restToken) {
      const r = await fetch(`${restUrl}/${incr ? 'incr' : 'get'}/${KEY}`, { headers: { Authorization: `Bearer ${restToken}` } });
      if (!r.ok) throw new Error('upstash ' + r.status);
      const j = await r.json();
      return res.status(200).json({ count: Number(j.result) || 0 });
    }
    // 3) Redis biasa
    const redisUrl = pick('REDIS_URL');
    if (!redisUrl) return res.status(503).json({ error: 'storage_not_configured' });
    const c = await getClient(redisUrl);
    const v = incr ? await c.incr(KEY) : await c.get(KEY);
    res.status(200).json({ count: Number(v) || 0 });
  } catch (e) {
    console.error('visit error:', e && e.message);
    res.status(500).json({ error: 'failed' });
  }
};
