// Appli Groupe Elevance (ex-DCRF) — serveur (Cloudflare Pages, mode avancé).
// Sert les fichiers de l'appli et l'API /api/* avec la base D1 (liaison « DB »).
// Réglage obligatoire dans Cloudflare : variable secrète TEAM_PASSWORD = mot de passe de l'équipe.

/* ================= Règles métier (identiques à l'appli) ================= */
const ROLES_ACTIFS = ["admin", "vendeur", "apporteur", "pose"];
const TYPES = {
  vente: { label: "Vente signée", peut: ["admin", "vendeur", "apporteur"], notif: { roles: ["admin", "pose"], vendeur: true } },
  annulation: { label: "Annulation", peut: ["admin", "vendeur", "apporteur"], notif: { roles: ["admin", "pose"], vendeur: true } },
  financement_ok: { label: "Financement accepté", peut: ["admin"], notif: { roles: ["admin", "pose"], vendeur: true } },
  financement_refus: { label: "Financement refusé", peut: ["admin"], notif: { roles: ["admin"], vendeur: true } },
  rdv: { label: "Nouveau RDV", peut: ["admin"], notif: { roles: [], vendeur: true } },
  pose_planifiee: { label: "Pose planifiée", peut: ["admin", "pose"], notif: { roles: ["admin"], vendeur: true } },
  pose_terminee: { label: "Pose terminée", peut: ["admin", "pose"], notif: { roles: ["admin"], vendeur: true } },
  sav: { label: "Problème chantier / SAV", peut: ["admin", "pose", "vendeur"], notif: { roles: ["admin", "pose"], vendeur: true } },
  encaissement: { label: "Encaissement", peut: ["admin"], notif: { roles: ["admin"], vendeur: false } },
  info: { label: "Message à l'équipe", peut: ["admin"], notif: { roles: ["admin", "vendeur", "apporteur", "pose"], vendeur: false } },
  // Types créés uniquement par le tableur (synchro automatique)
  facturation: { label: "Dossier facturé", peut: [], notif: { roles: ["admin"], vendeur: true } },
  classement: { label: "Classement & objectifs", peut: [], notif: { roles: ["admin", "vendeur", "apporteur"], vendeur: false } },
};
const VISIBLES_POSE = ["vente", "annulation", "financement_ok", "pose_planifiee", "pose_terminee", "sav", "info", "classement"];
const VISIBLES_TOUS = ["info", "classement"];
// Vendeurs et apporteurs voient aussi les ventes de toute l'équipe (émulation, classement)
const VISIBLES_EQUIPE = [...VISIBLES_TOUS, "vente"];
// Icônes Elevance (PNG) servies par le serveur : /elevance-180.png, /elevance-192.png, /elevance-512.png
const ICONES = {
  "/elevance-180.png": "iVBORw0KGgoAAAANSUhEUgAAALQAAAC0CAMAAAAKE/YAAAAAYFBMVEX///////7+//7+/v37/fr7+PT769v53ML30a/1y6T1yaH1yaDy9/Dp9OPf6t/H5K7G1tCh0XyMxGJ9wkKqwbipwLiowLemvrWOraFvlodPf206cFsyalUqZE4hXkcfXEUs2IR4AAADbklEQVR42u2c27aaMBRFUa5KuMlpBVH4/7+s1YNmGxDsIWSnY81H+zIJKys71nEcBwAAAAAAAAAAAAAAAAAAAAAAwP+G8KxT/mq6tk6tUvbq7i+XL4uc01N3p61cW5zzS/egFlYou1XbSTQ2BFucOooFwU6bTqFmXn7HSzfASfBvOpUm5990t7arGxuCnZ+ppajZB5s23a3o6EenhF/T0WUV6jHTnXPOTScd3jTmFa+ZbnRFffoGfD5NV5FSfjm3j+2bfzRGcnrfEqRVmAT7tekmnorDtOoe2+mRzuMV7OGmG5hJWj7Tajr7xdMQ5UyuKFNbTPAItld9VGa0GA1dw+gVZc7uIkeQkWDn5OA+fn7YG5hWaR3k//J22mrdaZVOFB/cpl6mVcGy6aaCnZtpuo+jaSTYbvXDsc3ANezzppt67GTtK8oSAdMe7KW2Ed3KR2e1L2N+9F7FWtNquuTMs1KwxcJdtco1rF563CFv7qJngGoWHyzJNFBrkT5r2O3S3NVolV40fs9g65X+redbk0qr9C8t5d8Im6Svx+ypvdSailqbtE4gDWlIQxrSkDYrvc2yLLFMWhTllcwq6eRQ3ig8e6SzsucgLJHePp2v1qkV0n5REjILpPs4PzEa7FnSaalSCN7SWTnEIWEs7RXyDsw4BHtSWsjOgi57tuUpLW/B++ZTP+EmPbSuZO0TdtLucIJpyplJ+6NLang7vpEm4RXjzb1+sMeliZf7yROZkx5KgB/uotCdyo456WxgrwW7+ErkD8x9CQdpv1Sm500Y39kF6oMVHKRTZZt5vXMc7wMl2AcO0okS5yiW6IP9OGdYrLTzvYY0zk/6YPfnTMZC+vbmH60Q7ON42Poe7GLLo/K8LEu/4+yGscpjO4r1vwuZcQmQ4xxJMQk3fC8Bvuzpyk8QelylpTjfqk6qvmeweUlvQiXFAx/xkh5e1tfF5yU9FmAac17SwWhVkELxOUlLKVCy6xrdjqPSU1rvHsmU9HQA5PAEPKSj6a0mP1fA4hIwp9SkQgxZSe/e7bLnORNxkPb285qhDzaLlXbCmSfH/ZzZ+SykN9c1jOZsLz/cr97Ubw6XuefzxsV/M/+v0v1vTW36ox39r3pbYZN0ctb480pH3y/V2645uo5liMQBAAAAAAAAAAAAAAAAAAAACn8Agp7veXhr5GwAAAAASUVORK5CYII=",
  "/elevance-192.png": "iVBORw0KGgoAAAANSUhEUgAAAMAAAADACAMAAABlApw1AAAAYFBMVEX///////7+//7+/v37/fr6+vf89/H87uH538f307L1zKT1yaH1yaDw9+zp8ejm7evj6+jV6cfO3NS41qqZz2uOxWd9wkKUsaZvlodciHhZhnVYhnROfmw2bFgkX0kfXEWoQl+sAAADpElEQVR42u2cXXuqMBCE7Un4UrBgELBV+P//srYqJjEinhrYfTrvXa0XO8nOZEO1iwUAAAAAAAAAAAAAAAAAAAAAAAAAAAAngk0uOJfftF132LCtP993P9RMN2Fz6M7sMobli7q7wrCNsl2n0yq27XOhkZzqV213w+eaUXp2LtgY4X3fuWFiBLP9W25GELVR8j63fn7n1f7fK27uCHEjWO1z6vns03ixZpOe/WLL2tyWgGj5Vp36AKQsY3BIT3MEZWCEByWas1FLbsK+Sc/h6ZScEez0dFa3oWuEfD8qKK23Kerp+XCjiBjBSs/BqVncT9r5rl4fT62qFVbzG8E5PDzhl7mNUD+fLJSMMCo9H50ZM141R6bn06c2keFh/Nw0jxFE/ZtnDo6Lz7wPrp6vYGYjPJ2exIxgDQ/5Cy4QU141rQb+74FANvNM2HZ6ilft5EQT9kt7d3ojWOn560UzZ0H/Rgh2r87vaZ+5ZD5O0CmN0Hjp2OnuCLL1c50yj/XG47MrX092jGho5QQCXh54uhEy/wI89On1eDwI/wI+fCZ0veAp4HLV3EmuAo552uwa5fOS71uAdyAAAiAAAiAAAv6YAJEFrAUU26oq12wFSFX9UDAVkJXVGcVSwHpb9ZSSn4Ci0ikzZgKEqiwKVgKCsqooKhgrQG//K0pyEVBUbsqAhwCj/Qv9p+2agQCprPApCBlhhIBMt+8p/g1HqH+0BRSuYh2iqAq40y43bUVUgLhvWEXDCMMCjNPLjkxjbxRJAaZXxfCvJT0B7vYPo0g6NyijJsDZ/jJJ03QZOS2S0RJQuFY3/K7/SCwc79pKUgJKR39Hy/RMEjiMUJASsL1NmHiV9iTh7UGtaO7AZV1FnOr0RrieaQVFD/T2DZLUIn4z7U7MA6ey+tPr2v6aAqHPS/NM1kPnwFqpvimiVeqgN0JQqEISvtAY7b9cOYxA+0Ym9fZPpN5Nq5iBgDCxnGu+IKgL0Bf83DJSb6kkoC1AP72WYf9q6nqVoABxb60d+0JRwEC33ziDooDBvLGyiaKAaDjxzfYKyQl4e1xfNP+Zdl+AMHpcPo7YVURLQDzKo7qVl7Sm0WRcc+hGiGgKeGTPmKiAePSk0BshJCUgXI6e1c5GiInFaJSMzsbgODCt5hlLBw+yMBw9IchQ4tMqf1NA1n93gKkAcfD/+Wy/nL+n0OZcBZy+e8fuX5YZfwZrdnW+AAAAAAAAAAAAAAAAAAAAAACAP8sXA7wacUpo5aMAAAAASUVORK5CYII=",
  "/elevance-512.png": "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",
};
const EMOJIS = ["👍", "🔥", "😂", "💪", "🏆"];
const COACH = ["t.hoarau.dcrf@gmail.com"]; // seules ces personnes voient l'espace Coach
const RESA_JOURS = 7; // durée de réservation d'un client sur la carte
const RESA_TABLE = "CREATE TABLE IF NOT EXISTS carte_resa (cle TEXT PRIMARY KEY, email TEXT, nom TEXT, motif TEXT, jusqua TEXT, cree_le TEXT)";
const DIRECTION = [
  ["t.hoarau.dcrf@gmail.com", "Tristan", "admin"],
  ["diagnostique.hf@gmail.com", "Elias", "admin"],
];

const SEL = "RENSRi1hcHBsaS12MQ"; // sel PBKDF2 (public)
const ITERATIONS = 10000;
const COOKIE = "dcrf_s";
const SESSION_JOURS = 180;

/* ================= Utilitaires ================= */
const enc = new TextEncoder();
const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers } });
const err = (msg, status = 400) => json({ erreur: msg }, status);
const nowSQL = () => new Date().toISOString().replace("T", " ").slice(0, 19);
const clean = (v, max = 200) => (v == null ? null : String(v).trim().slice(0, max) || null);
const normEmail = (e) => String(e || "").trim().toLowerCase().slice(0, 160);
const okEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
function b64u(buf) { const b = new Uint8Array(buf); let s = ""; for (const x of b) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
function unb64u(s) { s = String(s).replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; return Uint8Array.from(atob(s), (c) => c.charCodeAt(0)); }
const concat = (...a) => { const n = a.reduce((s, x) => s + x.length, 0); const o = new Uint8Array(n); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
async function sha256hex(s) { const h = await crypto.subtle.digest("SHA-256", enc.encode(s)); return [...new Uint8Array(h)].map((x) => x.toString(16).padStart(2, "0")).join(""); }
function safeEq(a, b) { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }
function cookieOf(req, name) { const m = (req.headers.get("Cookie") || "").match(new RegExp("(?:^|;\\s*)" + name + "=([^;]+)")); return m ? m[1] : null; }

/* ================= Base de données ================= */
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (email TEXT PRIMARY KEY, nom TEXT, role TEXT NOT NULL DEFAULT 'attente', chat_notif INTEGER NOT NULL DEFAULT 1, cree_le TEXT, vu_le TEXT)`,
  `CREATE TABLE IF NOT EXISTS sessions (id INTEGER PRIMARY KEY AUTOINCREMENT, token TEXT UNIQUE NOT NULL, email TEXT NOT NULL, nom TEXT, appareil TEXT, statut TEXT NOT NULL, cree_le TEXT, vu_le TEXT)`,
  `CREATE TABLE IF NOT EXISTS events (id INTEGER PRIMARY KEY AUTOINCREMENT, type TEXT NOT NULL, client TEXT, ville TEXT, montant REAL, organisme TEXT, date_evt TEXT, commentaire TEXT, vendeur_email TEXT, vendeur_nom TEXT, auteur_email TEXT, auteur_nom TEXT, cree_le TEXT)`,
  `CREATE TABLE IF NOT EXISTS chat (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT, nom TEXT, type TEXT NOT NULL DEFAULT 'msg', texte TEXT, defi_titre TEXT, defi_fin TEXT, gagnant_email TEXT, gagnant_nom TEXT, cree_le TEXT)`,
  `CREATE TABLE IF NOT EXISTS chat_reactions (msg_id INTEGER, email TEXT, emoji TEXT, PRIMARY KEY (msg_id, email, emoji))`,
  `CREATE TABLE IF NOT EXISTS chat_participants (msg_id INTEGER, email TEXT, nom TEXT, PRIMARY KEY (msg_id, email))`,
  `CREATE TABLE IF NOT EXISTS subs (endpoint TEXT PRIMARY KEY, email TEXT, p256dh TEXT, auth TEXT, appareil TEXT, cree_le TEXT)`,
  `CREATE TABLE IF NOT EXISTS config (cle TEXT PRIMARY KEY, valeur TEXT)`,
  `CREATE TABLE IF NOT EXISTS echecs (cle TEXT, ts INTEGER)`,
  `CREATE TABLE IF NOT EXISTS auto_vus (cle TEXT PRIMARY KEY, cree_le TEXT)`,
  `CREATE INDEX IF NOT EXISTS ev_vendeur ON events(vendeur_email)`,
  `CREATE INDEX IF NOT EXISTS sub_email ON subs(email)`,
  // Journal d'activité : ce que chacun fait dans l'appli (pages, outils ouverts, PDF…), avec l'heure
  `CREATE TABLE IF NOT EXISTS journal (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT, nom TEXT, action TEXT NOT NULL, detail TEXT, appareil TEXT, cree_le TEXT)`,
  `CREATE INDEX IF NOT EXISTS journal_date ON journal(cree_le)`,
  // Contrôle dossier : checklist des pièces cochée par le vendeur avant de remettre le dossier à Florence
  `CREATE TABLE IF NOT EXISTS controles (id INTEGER PRIMARY KEY AUTOINCREMENT, client TEXT, devis TEXT, produits TEXT, montant TEXT, paiement TEXT, organisme TEXT, couple INTEGER, pv INTEGER, docs TEXT, manquants TEXT, statut TEXT, note TEXT, vendeur_email TEXT, vendeur_nom TEXT, cree_le TEXT, maj_le TEXT, remis_le TEXT, remis_par TEXT)`,
  `CREATE INDEX IF NOT EXISTS controles_vendeur ON controles(vendeur_email)`,
  // Rappels du matin envoyés (historique 90 jours)
  `CREATE TABLE IF NOT EXISTS rappels (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT, nom TEXT, titre TEXT, corps TEXT, appareils INTEGER, auto INTEGER, cree_le TEXT)`,
];
let schemaOk = false;
async function ensureSchema(db) {
  if (schemaOk) return;
  await db.batch(SCHEMA.map((s) => db.prepare(s)));
  // Colonnes ajoutées pour la synchro du tableur (sans effet si elles existent déjà)
  const cols = (await db.prepare("PRAGMA table_info(events)").all()).results.map((c) => c.name);
  for (const [c, def] of [["source", "TEXT"], ["vendeurs", "TEXT"]]) {
    if (!cols.includes(c)) { try { await db.prepare(`ALTER TABLE events ADD COLUMN ${c} ${def}`).run(); } catch (e) {} }
  }
  const ucols = (await db.prepare("PRAGMA table_info(users)").all()).results.map((c) => c.name);
  if (!ucols.includes("rappel_notif")) { try { await db.prepare("ALTER TABLE users ADD COLUMN rappel_notif INTEGER NOT NULL DEFAULT 1").run(); } catch (e) {} }
  await db.batch(DIRECTION.map(([e, n, r]) => db.prepare("INSERT OR IGNORE INTO users (email, nom, role, cree_le) VALUES (?, ?, ?, ?)").bind(e, n, r, nowSQL())));
  schemaOk = true;
}

/* ================= Mot de passe ================= */
let expectedCache = null;
async function expectedProof(password) {
  if (expectedCache && expectedCache.p === password) return expectedCache.v;
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: unb64u(SEL), iterations: ITERATIONS, hash: "SHA-256" }, key, 256);
  expectedCache = { p: password, v: b64u(bits) };
  return expectedCache.v;
}

/* ================= Session ================= */
async function getSession(req, env) {
  const tok = cookieOf(req, COOKIE);
  if (!tok) return null;
  const row = await env.DB.prepare(
    `SELECT s.id, s.statut, s.appareil, s.vu_le AS s_vu, u.email, u.nom, u.role, u.chat_notif, u.rappel_notif, u.vu_le
     FROM sessions s JOIN users u ON u.email = s.email WHERE s.token = ?`).bind(await sha256hex(tok)).first();
  if (!row) return null;
  const t = Date.now();
  if (!row.s_vu || t - Date.parse(row.s_vu.replace(" ", "T") + "Z") > 10 * 60e3) {
    const n = nowSQL();
    await env.DB.batch([
      env.DB.prepare("UPDATE sessions SET vu_le = ? WHERE id = ?").bind(n, row.id),
      env.DB.prepare("UPDATE users SET vu_le = ? WHERE email = ?").bind(n, row.email),
    ]);
  }
  return row;
}
const actif = (me) => me && me.statut === "ok" && ROLES_ACTIFS.includes(me.role);

/* ================= Notifications (Web Push, RFC 8291 + VAPID) ================= */
async function vapidKeys(env) {
  const r = await env.DB.prepare("SELECT valeur FROM config WHERE cle = 'vapid'").first();
  if (r) return JSON.parse(r.valeur);
  const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const jwk = await crypto.subtle.exportKey("jwk", kp.privateKey);
  const pub = b64u(concat(new Uint8Array([4]), unb64u(jwk.x), unb64u(jwk.y)));
  const v = { jwk, pub };
  await env.DB.prepare("INSERT OR IGNORE INTO config (cle, valeur) VALUES ('vapid', ?)").bind(JSON.stringify(v)).run();
  const again = await env.DB.prepare("SELECT valeur FROM config WHERE cle = 'vapid'").first();
  return JSON.parse(again.valeur);
}
async function vapidHeader(endpoint, keys) {
  const aud = new URL(endpoint).origin;
  const head = b64u(enc.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const body = b64u(enc.encode(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: "mailto:t.hoarau.dcrf@gmail.com" })));
  const key = await crypto.subtle.importKey("jwk", keys.jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc.encode(head + "." + body));
  return `vapid t=${head}.${body}.${b64u(sig)}, k=${keys.pub}`;
}
async function hkdf(salt, ikm, info, len) {
  const k = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, k, len * 8));
}
async function encryptPayload(sub, text) {
  const uaPub = unb64u(sub.p256dh), auth = unb64u(sub.auth);
  const as = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const asPub = new Uint8Array(await crypto.subtle.exportKey("raw", as.publicKey));
  const uaKey = await crypto.subtle.importKey("raw", uaPub, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey }, as.privateKey, 256));
  const ikm = await hkdf(auth, shared, concat(enc.encode("WebPush: info\0"), uaPub, asPub), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, enc.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(salt, ikm, enc.encode("Content-Encoding: nonce\0"), 12);
  const aes = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, aes, concat(enc.encode(text), new Uint8Array([2]))));
  const rs = new Uint8Array([0, 0, 16, 0]);
  return concat(salt, rs, new Uint8Array([asPub.length]), asPub, ct);
}
async function sendPush(env, sub, payload, keys) {
  try {
    const body = await encryptPayload(sub, JSON.stringify(payload));
    const r = await fetch(sub.endpoint, {
      method: "POST",
      headers: { Authorization: await vapidHeader(sub.endpoint, keys), "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", TTL: "86400", Urgency: "high" },
      body,
    });
    if (r.status === 404 || r.status === 410) await env.DB.prepare("DELETE FROM subs WHERE endpoint = ?").bind(sub.endpoint).run();
    return r.ok;
  } catch (e) { return false; }
}
// Envoie à une liste d'e-mails ; renvoie le nombre de personnes ayant au moins un appareil
async function notify(env, emails, payload) {
  emails = [...new Set(emails.filter(Boolean))];
  if (!emails.length) return 0;
  const q = emails.map(() => "?").join(",");
  const { results } = await env.DB.prepare(`SELECT * FROM subs WHERE email IN (${q})`).bind(...emails).all();
  if (!results.length) return 0;
  const keys = await vapidKeys(env);
  await Promise.all(results.map((s) => sendPush(env, s, payload, keys)));
  return new Set(results.map((s) => s.email)).size;
}
async function emailsByRoles(env, roles) {
  if (!roles.length) return [];
  const q = roles.map(() => "?").join(",");
  const { results } = await env.DB.prepare(`SELECT email FROM users WHERE role IN (${q})`).bind(...roles).all();
  return results.map((r) => r.email);
}

function eur(n) { return n == null || n === "" || isNaN(n) ? "" : new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(Math.round(Number(n))) + " €"; }
function fmtDateEvt(s) {
  const m = String(s || "").match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/);
  if (!m) return "";
  const j = ["dim.", "lun.", "mar.", "mer.", "jeu.", "ven.", "sam."][new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).getUTCDay()];
  return `${j} ${m[3]}/${m[2]}` + (m[4] ? ` à ${+m[4]}h${m[5]}` : "");
}
function notifText(e) {
  const t = TYPES[e.type] || { label: e.type };
  const title = e.type === "info" ? `Message de ${e.auteur_nom || "la direction"}` : e.type === "classement" ? `🏆 ${e.client || t.label}` : t.label + (e.client ? ` · ${e.client}` : "");
  const bits = e.type === "info" ? [e.commentaire] : [e.vendeur_nom, e.organisme, e.montant ? eur(e.montant) : "", e.date_evt ? fmtDateEvt(e.date_evt) : "", e.ville, e.commentaire];
  return { title, body: bits.filter(Boolean).join(" · ").slice(0, 240) };
}

/* ================= Routes ================= */
async function readBody(req) { try { return await req.json(); } catch { return {}; } }

const routes = {
  "GET /api/connexion": async () => json({ sel: SEL, iterations: ITERATIONS }),

  "POST /api/connexion": async ({ req, env }) => {
    if (!env.TEAM_PASSWORD) return err("Le mot de passe de l'équipe n'est pas encore réglé dans Cloudflare.", 503);
    const b = await readBody(req);
    const email = normEmail(b.email), nom = clean(b.nom, 80), appareil = clean(b.appareil, 40) || "Navigateur";
    if (!okEmail(email) || !nom) return err("Indique ton nom et une adresse e-mail valide.");
    const ip = req.headers.get("CF-Connecting-IP") || "?";
    const since = Date.now() - 15 * 60e3;
    const fails = await env.DB.prepare("SELECT COUNT(*) AS n FROM echecs WHERE (cle = ? OR cle = ?) AND ts > ?").bind("ip:" + ip, "em:" + email, since).first();
    if (fails.n >= 8) return err("Trop d'essais. Réessaie dans 15 minutes.", 429);
    const good = await expectedProof(env.TEAM_PASSWORD);
    if (!safeEq(String(b.preuve || ""), good)) {
      await env.DB.batch([
        env.DB.prepare("INSERT INTO echecs (cle, ts) VALUES (?, ?), (?, ?)").bind("ip:" + ip, Date.now(), "em:" + email, Date.now()),
        env.DB.prepare("DELETE FROM echecs WHERE ts < ?").bind(Date.now() - 24 * 3600e3),
      ]);
      return err("Mot de passe incorrect.", 401);
    }
    let user = await env.DB.prepare("SELECT * FROM users WHERE email = ?").bind(email).first();
    if (!user) {
      await env.DB.prepare("INSERT INTO users (email, nom, role, cree_le) VALUES (?, ?, 'attente', ?)").bind(email, nom, nowSQL()).run();
      user = { email, nom, role: "attente" };
    } else if (!user.nom) {
      await env.DB.prepare("UPDATE users SET nom = ? WHERE email = ?").bind(nom, email).run();
    }
    const statut = user.role === "attente" ? "attente" : "ok";
    const tok = b64u(crypto.getRandomValues(new Uint8Array(32)));
    await env.DB.prepare("INSERT INTO sessions (token, email, nom, appareil, statut, cree_le, vu_le) VALUES (?, ?, ?, ?, ?, ?, ?)")
      .bind(await sha256hex(tok), email, nom, appareil, statut, nowSQL(), nowSQL()).run();
    if (statut === "attente") {
      const admins = await emailsByRoles(env, ["admin"]);
      await notify(env, admins, { title: "Demande d'accès à l'appli", body: `${nom} (${email}) · ${appareil}`, tag: "acces", url: "/#equipe" });
    }
    return json({ ok: true, connexion: statut }, 200, { "Set-Cookie": `${COOKIE}=${tok}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_JOURS * 86400}` });
  },

  "DELETE /api/connexion": async ({ req, env }) => {
    const tok = cookieOf(req, COOKIE);
    if (tok) await env.DB.prepare("DELETE FROM sessions WHERE token = ?").bind(await sha256hex(tok)).run();
    return json({ ok: true }, 200, { "Set-Cookie": `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0` });
  },

  "GET /api/carte-cle": async ({ env }) => {
    if (!env.CARTE_CLE) return err("La clé de la carte n'est pas réglée dans Cloudflare (variable CARTE_CLE).", 503);
    return json({ k: env.CARTE_CLE });
  },

  "GET /api/notes": async ({ env }) => {
    await env.DB.prepare("CREATE TABLE IF NOT EXISTS carte_notes (id INTEGER PRIMARY KEY AUTOINCREMENT, cle TEXT NOT NULL, statut TEXT, texte TEXT, auteur TEXT, cree_le TEXT)").run();
    const { results } = await env.DB.prepare("SELECT cle, statut, texte, auteur, cree_le FROM carte_notes ORDER BY id").all();
    return json({ notes: results });
  },

  "POST /api/notes": async ({ req, env, me }) => {
    const STATUTS = ["Décédé", "Déménagé", "Pas intéressé", "À rappeler", "RDV pris", "Client signé", "Faux numéro", "—", ""];
    await env.DB.prepare("CREATE TABLE IF NOT EXISTS carte_notes (id INTEGER PRIMARY KEY AUTOINCREMENT, cle TEXT NOT NULL, statut TEXT, texte TEXT, auteur TEXT, cree_le TEXT)").run();
    let b = {};
    try { b = await req.json(); } catch {}
    const cle = String(b.cle || "").slice(0, 40), statut = String(b.statut || ""), texte = String(b.texte || "").trim().slice(0, 1000);
    if (!cle || !STATUTS.includes(statut) || (!statut && !texte)) return err("Commentaire invalide");
    const auteur = me.nom || String(me.email).split("@")[0];
    const cree_le = new Date().toISOString().replace("T", " ").slice(0, 16);
    await env.DB.prepare("INSERT INTO carte_notes (cle, statut, texte, auteur, cree_le) VALUES (?, ?, ?, ?, ?)").bind(cle, statut, texte, auteur, cree_le).run();
    return json({ ok: true, note: { cle, statut, texte, auteur, cree_le } });
  },


  /* ---------- Carte : réservation d'un client pendant 7 jours ---------- */
  // Un vendeur qui positionne un RDV ou contacte un client le réserve : les autres le voient verrouillé 7 jours.
  "GET /api/reservations": async ({ env, me }) => {
    await env.DB.prepare(RESA_TABLE).run();
    const { results } = await env.DB.prepare("SELECT cle, email, nom, motif, jusqua FROM carte_resa WHERE jusqua > ?").bind(nowSQL()).all();
    return json({ reservations: results.map((r) => ({ ...r, mine: r.email === me.email })), moi: me.email, admin: me.role === "admin" });
  },

  "POST /api/reservations": async ({ req, env, me }) => {
    await env.DB.prepare(RESA_TABLE).run();
    const b = await readBody(req);
    const cle = String(b.cle || "").slice(0, 40), motif = b.motif === "rdv" ? "rdv" : "contact";
    if (!cle) return err("Client inconnu.");
    const n = nowSQL();
    const cur = await env.DB.prepare("SELECT * FROM carte_resa WHERE cle = ? AND jusqua > ?").bind(cle, n).first();
    const auteur = me.nom || String(me.email).split("@")[0];
    const note = (texte) => env.DB.prepare("INSERT INTO carte_notes (cle, statut, texte, auteur, cree_le) VALUES (?, '', ?, ?, ?)").bind(cle, texte, auteur, n.slice(0, 16));
    await env.DB.prepare("CREATE TABLE IF NOT EXISTS carte_notes (id INTEGER PRIMARY KEY AUTOINCREMENT, cle TEXT NOT NULL, statut TEXT, texte TEXT, auteur TEXT, cree_le TEXT)").run();
    if (b.action === "liberer") {
      if (!cur) return json({ ok: true });
      if (cur.email !== me.email && me.role !== "admin") return err("Seul " + (cur.nom || "le vendeur") + " ou la direction peut libérer ce client.", 403);
      await env.DB.batch([env.DB.prepare("DELETE FROM carte_resa WHERE cle = ?").bind(cle), note("🔓 Client libéré")]);
      return json({ ok: true });
    }
    if (cur && cur.email !== me.email) return err(`Déjà réservé par ${cur.nom || cur.email} jusqu'au ${cur.jusqua.slice(8, 10)}/${cur.jusqua.slice(5, 7)}.`, 409);
    const jusqua = new Date(Date.now() + RESA_JOURS * 864e5).toISOString().replace("T", " ").slice(0, 19);
    await env.DB.batch([
      env.DB.prepare("INSERT INTO carte_resa (cle, email, nom, motif, jusqua, cree_le) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(cle) DO UPDATE SET email = excluded.email, nom = excluded.nom, motif = excluded.motif, jusqua = excluded.jusqua, cree_le = excluded.cree_le")
        .bind(cle, me.email, auteur, motif, jusqua, n),
      note(`🔒 Réservé ${RESA_JOURS} jours (${motif === "rdv" ? "RDV positionné" : "client contacté"})`),
    ]);
    await env.DB.prepare("DELETE FROM carte_resa WHERE jusqua < ?").bind(n).run();
    return json({ ok: true, reservation: { cle, email: me.email, nom: auteur, motif, jusqua, mine: true } });
  },

  "GET /api/moi": async ({ env, me }) => {
    const base = { email: me.email, nom: me.nom, role: me.role, connexion: me.statut, chat_notif: me.chat_notif, rappel_notif: me.rappel_notif };
    if (!actif(me)) return json(base);
    const [eq, ap, ch, keys] = await Promise.all([
      env.DB.prepare("SELECT email, nom, role FROM users WHERE role IN ('admin','vendeur','apporteur','pose') ORDER BY nom").all(),
      env.DB.prepare("SELECT COUNT(*) AS n FROM subs WHERE email = ?").bind(me.email).first(),
      env.DB.prepare("SELECT MAX(id) AS m FROM chat").first(),
      vapidKeys(env),
    ]);
    return json({ ...base, vapidPublicKey: keys.pub, equipe: eq.results, appareils: ap.n, chatDernier: ch.m || 0, coach: COACH.includes(me.email) });
  },

  "POST /api/profil": async ({ req, env, me }) => {
    const nom = clean((await readBody(req)).nom, 80);
    if (!nom) return err("Indique ton nom.");
    await env.DB.batch([
      env.DB.prepare("UPDATE users SET nom = ? WHERE email = ?").bind(nom, me.email),
      env.DB.prepare("UPDATE sessions SET nom = ? WHERE email = ?").bind(nom, me.email),
    ]);
    return json({ ok: true });
  },

  "POST /api/preferences": async ({ req, env, me }) => {
    const b = await readBody(req);
    if ("chat_notif" in b) await env.DB.prepare("UPDATE users SET chat_notif = ? WHERE email = ?").bind(b.chat_notif ? 1 : 0, me.email).run();
    if ("rappel_notif" in b) await env.DB.prepare("UPDATE users SET rappel_notif = ? WHERE email = ?").bind(b.rappel_notif ? 1 : 0, me.email).run();
    return json({ ok: true });
  },

  "POST /api/abonnement": async ({ req, env, me }) => {
    const b = await readBody(req), s = b.subscription || {};
    if (!s.endpoint || !s.keys || !s.keys.p256dh || !s.keys.auth || !/^https:\/\//.test(s.endpoint)) return err("Abonnement invalide.");
    await env.DB.prepare("INSERT INTO subs (endpoint, email, p256dh, auth, appareil, cree_le) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(endpoint) DO UPDATE SET email = excluded.email, p256dh = excluded.p256dh, auth = excluded.auth, appareil = excluded.appareil")
      .bind(s.endpoint, me.email, s.keys.p256dh, s.keys.auth, clean(b.appareil, 40), nowSQL()).run();
    return json({ ok: true });
  },
  "DELETE /api/abonnement": async ({ req, env, me }) => {
    const b = await readBody(req);
    await env.DB.prepare("DELETE FROM subs WHERE endpoint = ? AND email = ?").bind(String(b.endpoint || ""), me.email).run();
    return json({ ok: true });
  },
  "POST /api/test-notif": async ({ env, me }) => {
    const n = await notify(env, [me.email], { title: "Test Elevance", body: "Les notifications fonctionnent sur cet appareil.", tag: "test", url: "/#reglages" });
    if (!n) return err("Aucun appareil abonné pour ton compte.");
    return json({ ok: true });
  },

  /* ---------- Fil ---------- */
  "GET /api/evenements": async ({ url, env, me }) => {
    const avant = parseInt(url.searchParams.get("avant")) || 0;
    const n = Math.min(200, Math.max(1, parseInt(url.searchParams.get("n")) || 40));
    const where = [], args = [];
    if (me.role === "pose") { where.push(`(type IN (${VISIBLES_POSE.map(() => "?").join(",")}) OR auteur_email = ?)`); args.push(...VISIBLES_POSE, me.email); }
    else if (me.role !== "admin") {
      where.push(`(vendeur_email = ? OR auteur_email = ? OR type IN (${VISIBLES_EQUIPE.map(() => "?").join(",")}) OR instr(',' || COALESCE(vendeurs, '') || ',', ',' || ? || ',') > 0)`);
      args.push(me.email, me.email, ...VISIBLES_EQUIPE, me.email);
    }
    if (avant) { where.push("id < ?"); args.push(avant); }
    const { results } = await env.DB.prepare(`SELECT * FROM events ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY id DESC LIMIT ${n + 1}`).bind(...args).all();
    return json({ evenements: results.slice(0, n), suite: results.length > n });
  },

  "POST /api/evenements": async ({ req, env, me, ctx }) => {
    const b = await readBody(req), t = TYPES[b.type];
    if (!t) return err("Type d'événement inconnu.");
    if (!t.peut.includes(me.role)) return err("Ton rôle ne permet pas de déclarer cet événement.", 403);
    let vEmail = null, vNom = null;
    if (me.role === "admin" || me.role === "pose") {
      if (b.vendeur_email) {
        const v = await env.DB.prepare("SELECT email, nom FROM users WHERE email = ?").bind(normEmail(b.vendeur_email)).first();
        if (v) { vEmail = v.email; vNom = v.nom; }
      }
    } else { vEmail = me.email; vNom = me.nom; }
    let montant = b.montant != null && b.montant !== "" ? parseFloat(String(b.montant).replace(/\s|€/g, "").replace(",", ".")) : null;
    if (montant != null && (!isFinite(montant) || montant < 0 || montant > 1e7)) return err("Montant invalide.");
    const date = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$/.test(b.date_evt || "") ? b.date_evt : null;
    const e = {
      type: b.type, client: clean(b.client, 120), ville: clean(b.ville, 80), montant, organisme: clean(b.organisme, 40), date_evt: date,
      commentaire: clean(b.commentaire, 2000), vendeur_email: vEmail, vendeur_nom: vNom, auteur_email: me.email, auteur_nom: me.nom, cree_le: nowSQL(),
    };
    if (b.type !== "info" && !e.client) return err("Indique le nom du client.");
    if (b.type === "info" && !e.commentaire) return err("Écris le message.");
    e.vendeurs = null;
    let binEmail = null;
    if (b.type === "vente" && vEmail && b.binome_email) {
      const bi = await env.DB.prepare("SELECT email, nom FROM users WHERE email = ? AND role IN ('admin','vendeur','apporteur')").bind(normEmail(b.binome_email)).first();
      if (bi && bi.email !== vEmail) { binEmail = bi.email; e.vendeurs = vEmail + "," + bi.email; e.vendeur_nom = (vNom || vEmail) + " + " + (bi.nom || bi.email); }
    }
    const r = await env.DB.prepare(`INSERT INTO events (type, client, ville, montant, organisme, date_evt, commentaire, vendeur_email, vendeur_nom, auteur_email, auteur_nom, cree_le, vendeurs)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).bind(e.type, e.client, e.ville, e.montant, e.organisme, e.date_evt, e.commentaire, e.vendeur_email, e.vendeur_nom, e.auteur_email, e.auteur_nom, e.cree_le, e.vendeurs).run();
    e.id = r.meta.last_row_id;
    let dest = await emailsByRoles(env, t.notif.roles);
    if (t.notif.vendeur && vEmail) dest.push(vEmail);
    if (t.notif.vendeur && binEmail) dest.push(binEmail);
    dest = dest.filter((x) => x !== me.email);
    const prevenus = await notify(env, dest, { ...notifText(e), tag: "evt-" + e.id, url: "/#fil" });
    return json({ ok: true, evenement: e, prevenus });
  },

  "DELETE /api/evenements": async ({ url, env, me }) => {
    const id = parseInt(url.searchParams.get("id"));
    const e = await env.DB.prepare("SELECT auteur_email FROM events WHERE id = ?").bind(id).first();
    if (!e) return err("Événement introuvable.", 404);
    if (me.role !== "admin" && e.auteur_email !== me.email) return err("Tu ne peux supprimer que ce que tu as déclaré.", 403);
    await env.DB.prepare("DELETE FROM events WHERE id = ?").bind(id).run();
    return json({ ok: true });
  },

  /* ---------- Synchro automatique depuis le tableur (script Google) ---------- */
  // Appelé par le script du tableur avec l'en-tête X-DCRF-Cle = variable secrète SYNC_KEY.
  // Chaque événement porte une « cle » unique : le même événement n'est jamais créé deux fois.
  "POST /api/auto": async ({ req, env }) => {
    if (!env.SYNC_KEY) return err("La variable secrète SYNC_KEY n'est pas réglée dans Cloudflare.", 503);
    if (!safeEq(String(req.headers.get("X-DCRF-Cle") || ""), String(env.SYNC_KEY))) return err("Clé de synchro refusée.", 401);
    const b = await readBody(req);
    if (b.test) return json({ ok: true, test: true });
    if (b.stats && typeof b.stats === "object") {
      const s = JSON.stringify(b.stats);
      if (s.length < 200000) await env.DB.prepare("INSERT INTO config (cle, valeur) VALUES ('stats', ?) ON CONFLICT(cle) DO UPDATE SET valeur = excluded.valeur").bind(s).run();
    }
    const list = Array.isArray(b.evenements) ? b.evenements.slice(0, 150) : [];
    const users = (await env.DB.prepare("SELECT email, nom FROM users WHERE role IN ('admin','vendeur','apporteur','pose')").all()).results;
    const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
    // Noms des vendeurs : ponctuation ignorée (« Romain.G » = « romain g »)
    const normNom = (s) => norm(s).replace(/[^a-z0-9]+/g, " ").trim();
    const findUser = (v) => {
      const em = normEmail(v && v.email);
      if (em) { const u = users.find((x) => x.email === em); if (u) return u; }
      const n = normNom(v && v.nom);
      if (!n) return null;
      const exact = users.find((x) => normNom(x.nom) === n);
      if (exact) return exact;
      const p = n.split(" ")[0];
      const cands = users.filter((x) => normNom(x.nom).split(" ")[0] === p);
      return cands.length === 1 ? cands[0] : cands.find((x) => /\.dcrf@/.test(x.email)) || cands[0] || null;
    };
    const ilYa = (j) => new Date(Date.now() - j * 864e5).toISOString().replace("T", " ").slice(0, 19);
    let crees = 0, ignores = 0;
    for (const x of list) {
      const t = TYPES[x.type], cle = clean(x.cle, 200);
      if (!t || !cle) { ignores++; continue; }
      const vu = await env.DB.prepare("INSERT OR IGNORE INTO auto_vus (cle, cree_le) VALUES (?, ?)").bind(cle, nowSQL()).run();
      if (!vu.meta.changes) { ignores++; continue; }
      const client = clean(x.client, 120);
      // Déjà déclaré à la main dans l'appli ces 4 derniers jours ? On ne le double pas.
      const mot = norm(x.nom_cle || "").replace(/[^a-z0-9 -]/g, "");
      if (mot.length >= 3 && x.type !== "classement") {
        const dup = await env.DB.prepare("SELECT id FROM events WHERE type = ? AND source IS NULL AND lower(client) LIKE ? AND cree_le > ?").bind(x.type, "%" + mot + "%", ilYa(4)).first();
        if (dup) { ignores++; continue; }
      }
      const vs = (Array.isArray(x.vendeurs) ? x.vendeurs : []).map((v) => ({ v, u: findUser(v) }));
      const emails = [...new Set(vs.map((o) => o.u && o.u.email).filter(Boolean))];
      const noms = vs.map((o) => (o.u && o.u.nom) || clean(o.v && o.v.nom, 40)).filter(Boolean);
      let montant = x.montant != null && x.montant !== "" ? parseFloat(x.montant) : null;
      if (montant != null && (!isFinite(montant) || montant < 0 || montant > 1e7)) montant = null;
      const e = {
        type: x.type, client, ville: clean(x.ville, 80), montant, organisme: clean(x.organisme, 40),
        date_evt: /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$/.test(x.date_evt || "") ? x.date_evt : null,
        commentaire: clean(x.commentaire, 2000), vendeur_email: emails[0] || null, vendeur_nom: noms.join(" + ") || null,
        auteur_email: null, auteur_nom: "Tableur Elevance", cree_le: nowSQL(), source: "tableur", vendeurs: emails.join(",") || null,
      };
      const r = await env.DB.prepare(`INSERT INTO events (type, client, ville, montant, organisme, date_evt, commentaire, vendeur_email, vendeur_nom, auteur_email, auteur_nom, cree_le, source, vendeurs)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).bind(e.type, e.client, e.ville, e.montant, e.organisme, e.date_evt, e.commentaire, e.vendeur_email, e.vendeur_nom, e.auteur_email, e.auteur_nom, e.cree_le, e.source, e.vendeurs).run();
      e.id = r.meta.last_row_id;
      crees++;
      let dest = await emailsByRoles(env, t.notif.roles);
      if (t.notif.vendeur) dest.push(...emails);
      await notify(env, dest, { ...notifText(e), tag: "evt-" + e.id, url: "/#fil" });
    }
    // Ménage : on garde 1 an de clés
    await env.DB.prepare("DELETE FROM auto_vus WHERE cree_le < ?").bind(ilYa(365)).run();
    return json({ ok: true, crees, ignores });
  },

  /* ---------- Coach (réservé à Tristan) ---------- */
  "GET /api/stats": async ({ env, me }) => {
    if (me.role === "pose") return json({ stats: null });
    const r = await env.DB.prepare("SELECT valeur FROM config WHERE cle = 'stats'").first();
    return json({ stats: r ? JSON.parse(r.valeur) : null });
  },

  /* ---------- Journal d'activité ---------- */
  "POST /api/journal": async ({ req, env, me }) => {
    const b = await readBody(req);
    const action = clean(b.action, 40);
    if (!action) return err("Action manquante.");
    // Pas deux fois la même ligne en moins d'une minute (double clic, rechargement)
    const det = clean(b.detail, 200);
    const dernier = await env.DB.prepare("SELECT id FROM journal WHERE email = ? AND action = ? AND COALESCE(detail,'') = ? AND cree_le > ?")
      .bind(me.email, action, det || "", new Date(Date.now() - 60e3).toISOString().replace("T", " ").slice(0, 19)).first();
    if (dernier) return json({ ok: true, doublon: true });
    await env.DB.prepare("INSERT INTO journal (email, nom, action, detail, appareil, cree_le) VALUES (?, ?, ?, ?, ?, ?)")
      .bind(me.email, me.nom, action, det, clean(b.appareil, 30) || me.appareil || null, nowSQL()).run();
    return json({ ok: true });
  },
  "GET /api/journal": async ({ url, env, me }) => {
    if (me.role !== "admin") return err("Réservé à la direction.", 403);
    const de = clean(url.searchParams.get("de"), 19), a = clean(url.searchParams.get("a"), 19);
    if (!de || !a) return err("Période manquante.");
    const [j, ev, ch, co] = await Promise.all([
      env.DB.prepare("SELECT email, nom, action, detail, appareil, cree_le FROM journal WHERE cree_le >= ? AND cree_le < ? ORDER BY cree_le LIMIT 3000").bind(de, a).all(),
      env.DB.prepare("SELECT auteur_email AS email, auteur_nom AS nom, type, client, cree_le FROM events WHERE source IS NULL AND auteur_email IS NOT NULL AND cree_le >= ? AND cree_le < ? ORDER BY cree_le").bind(de, a).all(),
      env.DB.prepare("SELECT email, nom, type, cree_le FROM chat WHERE cree_le >= ? AND cree_le < ? ORDER BY cree_le").bind(de, a).all(),
      env.DB.prepare("SELECT email, nom, appareil, cree_le FROM sessions WHERE cree_le >= ? AND cree_le < ? ORDER BY cree_le").bind(de, a).all(),
    ]);
    return json({ journal: j.results, declarations: ev.results, chat: ch.results, connexions: co.results });
  },

  // Prix de la bibliothèque OBAT (copiés depuis OBAT par la direction) : lus par les outils (étude solaire…)
  "GET /api/prix": async ({ env }) => {
    const r = await env.DB.prepare("SELECT valeur FROM config WHERE cle = 'prix_obat'").first();
    if (!r) return json({ items: [], maj: null });
    try { return json(JSON.parse(r.valeur)); } catch { return json({ items: [], maj: null }); }
  },
  "POST /api/prix": async ({ req, env, me }) => {
    if (me.role !== "admin") return err("Réservé à la direction.", 403);
    const b = await readBody(req);
    if (!Array.isArray(b.items) || !b.items.length) return err("Aucun article reçu.");
    const items = b.items.slice(0, 1500).map((x) => ({ n: clean(x.n, 400) || "", f: clean(x.f, 160) || "", p: Math.max(0, Number(x.p) || 0), u: clean(x.u, 8) || "", d: !!x.d })).filter((x) => x.n);
    const data = { items, maj: nowSQL(), par: me.nom };
    await env.DB.prepare("INSERT INTO config (cle, valeur) VALUES ('prix_obat', ?) ON CONFLICT(cle) DO UPDATE SET valeur = excluded.valeur").bind(JSON.stringify(data)).run();
    return json({ ok: true, n: items.length, maj: data.maj });
  },
  // Contrôle dossier (sans IA) : le vendeur voit les siens, la direction et la pose voient tout
  "GET /api/controles": async ({ env, me }) => {
    const tous = ["admin", "pose"].includes(me.role);
    const r = tous
      ? await env.DB.prepare("SELECT * FROM controles ORDER BY maj_le DESC LIMIT 300").all()
      : await env.DB.prepare("SELECT * FROM controles WHERE vendeur_email = ? ORDER BY maj_le DESC LIMIT 200").bind(me.email).all();
    const pj = (v, d) => { try { return JSON.parse(v) ?? d; } catch { return d; } };
    return json({ controles: r.results.map((c) => ({ ...c, docs: pj(c.docs, {}), manquants: pj(c.manquants, []) })) });
  },
  "POST /api/controles": async ({ req, env, me }) => {
    const b = await readBody(req);
    const id = Math.max(0, parseInt(b.id, 10) || 0);
    const dir = ["admin", "pose"].includes(me.role);
    if (!dir && !["vendeur", "apporteur"].includes(me.role)) return err("Accès réservé à l'équipe.", 403);
    let ex = null;
    if (id) {
      ex = await env.DB.prepare("SELECT * FROM controles WHERE id = ?").bind(id).first();
      if (!ex) return err("Contrôle introuvable.", 404);
      if (!dir && ex.vendeur_email !== me.email) return err("Ce dossier n'est pas à toi.", 403);
    }
    if (b.statut === "remis") {
      if (!dir) return err("Réservé à la direction.", 403);
      if (!ex) return err("Contrôle introuvable.", 404);
      await env.DB.prepare("UPDATE controles SET statut = 'remis', remis_le = ?, remis_par = ?, maj_le = ? WHERE id = ?").bind(nowSQL(), me.nom, nowSQL(), id).run();
      return json({ ok: true, id });
    }
    const client = clean(b.client, 120);
    if (!client) return err("Nom du client manquant.");
    const manq = Array.isArray(b.manquants) ? b.manquants.slice(0, 30).map((x) => clean(x, 120)).filter(Boolean) : [];
    const docs = {};
    if (b.docs && typeof b.docs === "object") for (const [k, v] of Object.entries(b.docs).slice(0, 40)) { const kk = clean(k, 40); if (kk) docs[kk] = !!v; }
    const statut = manq.length ? "a_completer" : "pret";
    const paie = ["comptant", "financement", "rac"].includes(b.paiement) ? b.paiement : null;
    const vals = [client, clean(b.devis, 40), clean(b.produits, 200), clean(b.montant, 30), paie, clean(b.organisme, 60), b.couple ? 1 : 0, b.pv ? 1 : 0, JSON.stringify(docs), JSON.stringify(manq), statut, clean(b.note, 500), nowSQL()];
    if (ex) {
      await env.DB.prepare("UPDATE controles SET client = ?, devis = ?, produits = ?, montant = ?, paiement = ?, organisme = ?, couple = ?, pv = ?, docs = ?, manquants = ?, statut = ?, note = ?, maj_le = ? WHERE id = ?").bind(...vals, id).run();
      return json({ ok: true, id, statut });
    }
    const r = await env.DB.prepare("INSERT INTO controles (client, devis, produits, montant, paiement, organisme, couple, pv, docs, manquants, statut, note, maj_le, vendeur_email, vendeur_nom, cree_le) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
      .bind(...vals, me.email, me.nom, nowSQL()).run();
    return json({ ok: true, id: r.meta.last_row_id, statut });
  },

  "GET /api/coach": async ({ env, me }) => {
    if (!COACH.includes(me.email)) return err("Réservé à Tristan.", 403);
    const r = await env.DB.prepare("SELECT valeur FROM config WHERE cle = 'stats'").first();
    return json({ stats: r ? JSON.parse(r.valeur) : null });
  },

  /* ---------- Équipe (direction) ---------- */
  "GET /api/utilisateurs": async ({ env, me }) => {
    if (me.role !== "admin") return err("Réservé à la direction.", 403);
    const { results } = await env.DB.prepare(`SELECT u.email, u.nom, u.role, u.vu_le, (SELECT COUNT(*) FROM subs s WHERE s.email = u.email) AS appareils FROM users u ORDER BY u.role = 'attente' DESC, u.nom`).all();
    return json({ utilisateurs: results });
  },
  "POST /api/utilisateurs": async ({ req, env, me }) => {
    if (me.role !== "admin") return err("Réservé à la direction.", 403);
    const b = await readBody(req), email = normEmail(b.email), role = String(b.role || "");
    if (!okEmail(email)) return err("Adresse e-mail invalide.");
    if (![...ROLES_ACTIFS, "bloque"].includes(role)) return err("Rôle invalide.");
    if (email === me.email) return err("Tu ne peux pas changer ton propre rôle.");
    const ex = await env.DB.prepare("SELECT email FROM users WHERE email = ?").bind(email).first();
    if (ex) await env.DB.prepare("UPDATE users SET role = ?, nom = COALESCE(?, nom) WHERE email = ?").bind(role, clean(b.nom, 80), email).run();
    else await env.DB.prepare("INSERT INTO users (email, nom, role, cree_le) VALUES (?, ?, ?, ?)").bind(email, clean(b.nom, 80), role, nowSQL()).run();
    if (role !== "bloque") await env.DB.prepare("UPDATE sessions SET statut = 'ok' WHERE email = ? AND statut = 'attente'").bind(email).run();
    return json({ ok: true });
  },
  "GET /api/sessions": async ({ env, me }) => {
    if (me.role !== "admin") return err("Réservé à la direction.", 403);
    const { results } = await env.DB.prepare(`SELECT s.id, s.email, COALESCE(u.nom, s.nom) AS nom, u.role, s.statut, s.appareil, s.cree_le, s.vu_le
      FROM sessions s LEFT JOIN users u ON u.email = s.email ORDER BY s.statut = 'attente' DESC, COALESCE(s.vu_le, s.cree_le) DESC LIMIT 100`).all();
    return json({ sessions: results });
  },
  "POST /api/sessions": async ({ req, env, me }) => {
    if (me.role !== "admin") return err("Réservé à la direction.", 403);
    const b = await readBody(req), id = parseInt(b.id);
    const s = await env.DB.prepare("SELECT s.*, u.role FROM sessions s LEFT JOIN users u ON u.email = s.email WHERE s.id = ?").bind(id).first();
    if (!s) return err("Connexion introuvable.", 404);
    if (b.action === "valider") {
      if (s.role === "attente") {
        if (!ROLES_ACTIFS.includes(b.role)) return err("Choisis son rôle.");
        await env.DB.prepare("UPDATE users SET role = ? WHERE email = ?").bind(b.role, s.email).run();
      }
      await env.DB.prepare("UPDATE sessions SET statut = 'ok' WHERE email = ? AND statut = 'attente'").bind(s.email).run();
      await notify(env, [s.email], { title: "Accès validé", body: "Bienvenue dans l'appli Groupe Elevance.", tag: "acces-ok", url: "/" });
    } else if (b.action === "refuser" || b.action === "deconnecter") {
      if (s.email === me.email && b.action === "deconnecter" && cookieOf(req, COOKIE) && s.token === (await sha256hex(cookieOf(req, COOKIE)))) return err("C'est l'appareil que tu utilises : passe par « Se déconnecter ».");
      await env.DB.prepare("DELETE FROM sessions WHERE id = ?").bind(id).run();
    } else return err("Action inconnue.");
    return json({ ok: true });
  },

  /* ---------- Chat ---------- */
  "GET /api/chat": async ({ url, env }) => {
    const apres = parseInt(url.searchParams.get("apres")) || 0;
    let msgs;
    if (apres) msgs = (await env.DB.prepare("SELECT * FROM chat WHERE id > ? ORDER BY id LIMIT 200").bind(apres).all()).results;
    else msgs = (await env.DB.prepare("SELECT * FROM (SELECT * FROM chat ORDER BY id DESC LIMIT 150) ORDER BY id").all()).results;
    const defis = (await env.DB.prepare("SELECT * FROM chat WHERE type = 'defi' ORDER BY id DESC LIMIT 30").all()).results;
    const all = [...msgs, ...defis];
    const ids = [...new Set(all.map((m) => m.id))];
    if (ids.length) {
      const q = ids.map(() => "?").join(",");
      const [rx, pa] = await Promise.all([
        env.DB.prepare(`SELECT msg_id, email, emoji FROM chat_reactions WHERE msg_id IN (${q})`).bind(...ids).all(),
        env.DB.prepare(`SELECT msg_id, email, nom FROM chat_participants WHERE msg_id IN (${q})`).bind(...ids).all(),
      ]);
      for (const m of all) {
        m.reactions = rx.results.filter((r) => r.msg_id === m.id).map((r) => ({ email: r.email, emoji: r.emoji }));
        m.participants = pa.results.filter((r) => r.msg_id === m.id).map((r) => ({ email: r.email, nom: r.nom }));
      }
    }
    return json({ messages: msgs, defis, suite: false });
  },

  "POST /api/chat": async ({ req, env, me }) => {
    const b = await readBody(req);
    const others = async () => (await env.DB.prepare("SELECT email FROM users WHERE role IN ('admin','vendeur','apporteur','pose') AND chat_notif = 1 AND email != ?").bind(me.email).all()).results.map((r) => r.email);
    if (b.action) {
      const id = parseInt(b.id);
      const m = await env.DB.prepare("SELECT * FROM chat WHERE id = ?").bind(id).first();
      if (!m) return err("Message introuvable.", 404);
      if (b.action === "reaction") {
        if (!EMOJIS.includes(b.emoji)) return err("Réaction inconnue.");
        const ex = await env.DB.prepare("SELECT 1 FROM chat_reactions WHERE msg_id = ? AND email = ? AND emoji = ?").bind(id, me.email, b.emoji).first();
        if (ex) await env.DB.prepare("DELETE FROM chat_reactions WHERE msg_id = ? AND email = ? AND emoji = ?").bind(id, me.email, b.emoji).run();
        else await env.DB.prepare("INSERT INTO chat_reactions (msg_id, email, emoji) VALUES (?, ?, ?)").bind(id, me.email, b.emoji).run();
      } else if (b.action === "participer") {
        if (m.type !== "defi" || m.gagnant_email) return err("Ce défi n'est plus ouvert.");
        const ex = await env.DB.prepare("SELECT 1 FROM chat_participants WHERE msg_id = ? AND email = ?").bind(id, me.email).first();
        if (ex) await env.DB.prepare("DELETE FROM chat_participants WHERE msg_id = ? AND email = ?").bind(id, me.email).run();
        else await env.DB.prepare("INSERT INTO chat_participants (msg_id, email, nom) VALUES (?, ?, ?)").bind(id, me.email, me.nom).run();
      } else if (b.action === "gagnant") {
        if (m.type !== "defi") return err("Ce n'est pas un défi.");
        if (m.email !== me.email && me.role !== "admin") return err("Seul celui qui a lancé le défi peut désigner le gagnant.", 403);
        const w = await env.DB.prepare("SELECT email, nom FROM users WHERE email = ?").bind(normEmail(b.email)).first();
        if (!w) return err("Personne introuvable.");
        await env.DB.prepare("UPDATE chat SET gagnant_email = ?, gagnant_nom = ? WHERE id = ?").bind(w.email, w.nom, id).run();
        await notify(env, [...(await others()), me.email].filter((x) => x !== me.email), { title: "🏆 Défi remporté", body: `${w.nom} remporte « ${m.defi_titre} »`, tag: "defi-" + id, url: "/#chat" });
      } else if (b.action === "supprimer") {
        if (m.email !== me.email && me.role !== "admin") return err("Tu ne peux supprimer que tes messages.", 403);
        await env.DB.batch([
          env.DB.prepare("DELETE FROM chat WHERE id = ?").bind(id),
          env.DB.prepare("DELETE FROM chat_reactions WHERE msg_id = ?").bind(id),
          env.DB.prepare("DELETE FROM chat_participants WHERE msg_id = ?").bind(id),
        ]);
      } else return err("Action inconnue.");
      return json({ ok: true });
    }
    if (b.defi) {
      const titre = clean(b.defi.titre, 120);
      if (!titre) return err("Écris le défi.");
      const fin = /^\d{4}-\d{2}-\d{2}$/.test(b.defi.fin || "") ? b.defi.fin : null;
      const r = await env.DB.prepare("INSERT INTO chat (email, nom, type, texte, defi_titre, defi_fin, cree_le) VALUES (?, ?, 'defi', ?, ?, ?, ?)").bind(me.email, me.nom, clean(b.defi.texte, 1000), titre, fin, nowSQL()).run();
      await notify(env, await others(), { title: `Défi lancé par ${me.nom}`, body: titre, tag: "defi-" + r.meta.last_row_id, url: "/#chat" });
      return json({ ok: true, id: r.meta.last_row_id });
    }
    const texte = clean(b.texte, 2000);
    if (!texte) return err("Message vide.");
    const r = await env.DB.prepare("INSERT INTO chat (email, nom, type, texte, cree_le) VALUES (?, ?, 'msg', ?, ?)").bind(me.email, me.nom, texte, nowSQL()).run();
    await notify(env, await others(), { title: me.nom || "Chat Elevance", body: texte.slice(0, 200), tag: "chat", url: "/#chat" });
    return json({ ok: true, id: r.meta.last_row_id });
  },
};

const PUBLIC = new Set(["GET /api/connexion", "POST /api/connexion", "DELETE /api/connexion", "POST /api/auto"]);
const EN_ATTENTE_OK = new Set(["GET /api/moi"]);

/* ================= Relais PVGIS (simulateur solaire) ================= */
async function pvgis(url) {
  const q = url.searchParams;
  const num = (k, min, max) => { const v = parseFloat(q.get(k)); return Number.isFinite(v) && v >= min && v <= max ? v : null; };
  const lat = num("lat", 41, 52), lon = num("lon", -6, 10), angle = num("angle", 0, 90), aspect = num("aspect", -180, 180);
  if (lat === null || lon === null || angle === null || aspect === null) return err("Paramètres invalides");
  const params = `lat=${lat}&lon=${lon}&peakpower=1&loss=14&angle=${angle}&aspect=${aspect}&outputformat=json`;
  for (const v of ["v5_3", "v5_2"]) {
    try {
      const r = await fetch(`https://re.jrc.ec.europa.eu/api/${v}/PVcalc?${params}`, { cf: { cacheTtl: 2592000, cacheEverything: true } });
      if (!r.ok) continue;
      const d = await r.json();
      return json({ E_y: d.outputs.totals.fixed.E_y, monthly: d.outputs.monthly.fixed.map((m) => m.E_m), source: "PVGIS " + v.replace("_", ".") });
    } catch (e) {}
  }
  return err("PVGIS indisponible", 502);
}

/* ================= Rappels du matin : dossiers en attente et actions à mener ================= */
// Même calcul que l'accueil de l'appli : chaque vente devient un dossier, suivi jusqu'à l'encaissement.
// Fonctions pures (pas de base de données) : utilisées par le serveur et par l'aperçu de démonstration.
const R_norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const R_date = (s) => new Date(String(s).replace(" ", "T") + (String(s).endsWith("Z") ? "" : "Z"));
function R_vendeurs(e) {
  const emails = e.vendeurs ? String(e.vendeurs).split(",").filter(Boolean) : [e.vendeur_email, e.binome_email].filter(Boolean);
  const noms = e.vendeurs ? String(e.vendeur_nom || "").split(" + ") : [e.vendeur_nom, e.binome_nom];
  return emails.map((em, i) => [em, noms[i] || null]);
}
const R_baseNom = (s) => R_norm(String(s || "").split(/\s[–—-]\s|\(/)[0]).replace(/^(m et mme|m mme|mme|mr|m|monsieur|madame) /, "");
const R_suffixe = (s) => { const p = String(s || "").split(/\s[–—-]\s/); return p.length > 1 ? R_norm(p.slice(1).join(" ").replace(/\(.*?\)/g, "")) : ""; };
const R_provisoire = (v) => R_norm(v.client).startsWith("a completer");
const R_memesVendeurs = (a, b) => { const x = new Set(R_vendeurs(a).map(([em]) => em)); return R_vendeurs(b).some(([em]) => x.has(em)); };
const R_famille = (s) => R_baseNom(s).split(" ")[0] || "";
const R_ref = (e) => ((String(e.commentaire || "").match(/dossier (D\d+)/) || [])[1] || "");
const R_SUITE = ["annulation", "financement_ok", "financement_refus", "pose_planifiee", "pose_terminee", "facturation", "encaissement"];
function R_trouver(ds, e) {
  const ref = R_ref(e), full = R_norm(e.client), base = R_baseNom(e.client), fam = R_famille(e.client), suf = R_suffixe(e.client);
  const memeProduit = (d) => { const s2 = R_suffixe(d.vente.client); return suf && s2 && s2.length >= 3 && (suf === s2 || suf.includes(s2) || s2.includes(suf)); };
  const tiers = [
    () => (ref ? ds.filter((d) => R_ref(d.vente) === ref) : []),
    () => ds.filter((d) => R_norm(d.vente.client) === full),
    () => ds.filter((d) => R_provisoire(d.vente) && memeProduit(d) && R_memesVendeurs(d.vente, e)),
    () => ds.filter((d) => R_baseNom(d.vente.client) === base),
    () => (fam.length >= 3 ? ds.filter((d) => R_famille(d.vente.client) === fam) : []),
  ];
  let cands = [];
  for (const t of tiers) { cands = t(); if (cands.length) break; }
  if (!cands.length) return null;
  const mesV = new Set(R_vendeurs(e).map(([em]) => em));
  const deja = (d) => (e.type === "pose_terminee" && d.pose && d.pose.etat === "terminee") || (e.type === "encaissement" && d.encaisse) || (e.type === "annulation" && d.annule) || (e.type === "facturation" && d.facture);
  const score = (d) => (R_vendeurs(d.vente).some(([em]) => mesV.has(em)) ? 4 : 0) + (deja(d) ? 0 : 2) + (memeProduit(d) ? 3 : 0) + (R_date(d.vente.cree_le) <= R_date(e.cree_le) ? 1 : 0);
  return cands.slice().sort((a, b) => score(b) - score(a) || R_date(b.vente.cree_le) - R_date(a.vente.cree_le))[0];
}
function R_dossiers(list) {
  const evts = [...list].filter((e) => e.client).sort((a, b) => R_date(a.cree_le) - R_date(b.cree_le) || a.id - b.id);
  let ds = [];
  const vus = new Set();
  evts.forEach((e) => {
    if (e.type !== "vente") return;
    const k = R_norm(e.client) + "|" + Math.round(+e.montant || 0);
    if (vus.has(k)) return;
    vus.add(k);
    ds.push({ vente: e, fin: null, pose: null, annule: false, encaisse: false, facture: false });
  });
  ds = ds.filter((d) => !R_provisoire(d.vente) || !ds.some((o) => !R_provisoire(o.vente) && Math.abs((+o.vente.montant || 0) - (+d.vente.montant || 0)) < 1 && (R_suffixe(o.vente.client) === R_suffixe(d.vente.client) || R_memesVendeurs(o.vente, d.vente))));
  evts.forEach((e) => {
    if (!R_SUITE.includes(e.type)) return;
    const d = R_trouver(ds, e); if (!d) return;
    if (e.type === "annulation") d.annule = true;
    if (e.type === "financement_ok") d.fin = "ok";
    if (e.type === "financement_refus") d.fin = "refus";
    if (e.type === "pose_planifiee" && !(d.pose && d.pose.etat === "terminee")) d.pose = { etat: "planifiee", date: e.date_evt };
    if (e.type === "pose_terminee") d.pose = { etat: "terminee" };
    if (e.type === "facturation") d.facture = true;
    if (e.type === "encaissement") d.encaisse = true;
  });
  return ds;
}
// Étape d'un dossier (mêmes clés que l'accueil). auj = date du jour à Paris, « AAAA-MM-JJ »
function R_etat(d, auj, now) {
  const v = d.vente;
  const credit = v.financement ? v.financement !== "Comptant" : !!v.organisme || /financement|sofinco|cetelem|franfinance|domofinance/i.test(v.commentaire || "");
  const jours = Math.max(0, Math.floor((now - R_date(v.cree_le)) / 864e5));
  if (d.annule) return { cle: "annule", jours };
  if (d.encaisse) return { cle: "fini", jours };
  if (d.pose && d.pose.etat === "terminee") return { cle: "encaisser", jours };
  if (d.pose && d.pose.etat === "planifiee") return { cle: "planifiee", passee: String(d.pose.date || "").slice(0, 10) < auj, jours };
  if (credit && d.fin === "refus") return { cle: "refus", jours };
  if (credit && !d.fin) return { cle: "fin", jours };
  return { cle: "pose", jours };
}
const R_court = (s) => String(s || "").replace(/\s*\((?:D2026\d+|binôme[^)]*)\)\s*/gi, " ").trim().split(/\s[–—-]\s/)[0].trim();
const R_liste = (noms, max = 3) => { const u = [...new Set(noms.filter(Boolean))]; return u.slice(0, max).join(", ") + (u.length > max ? ` +${u.length - max}` : ""); };
const R_prenom = (n) => String(n || "").split(" ")[0];
// Délai avant de rappeler à un vendeur un financement encore en attente
const R_JOURS_FIN = 7;

// Calcule le rappel de chaque personne de l'équipe.
// data = { events, users:[{email,nom,role,rappel_notif,appareils}], accesEnAttente, controles, stats, auj, now }
function R_calcul(data) {
  const now = data.now || Date.now();
  const ds = R_dossiers(data.events || []).map((d) => ({ d, s: R_etat(d, data.auj, now) }));
  const S = data.stats || {}, TP = S.poses || {}, TE = S.encaissements || {};
  const ctl = (data.controles || []).map((c) => ({ ...c, manquants: Array.isArray(c.manquants) ? c.manquants : (() => { try { return JSON.parse(c.manquants || "[]"); } catch (e) { return []; } })() }));
  const cle = (k, l = ds) => l.filter((x) => x.s.cle === k);
  // Vente au nom provisoire « À compléter – PAC air-air » : on affiche le produit et le vendeur
  const label = (v) => (R_provisoire(v) ? `${String(v.client).split(/\s[–—-]\s/).slice(1).join(" ").trim() || "vente"} de ${R_prenom(v.vendeur_nom) || "?"}` : R_court(v.client));
  const noms = (l) => R_liste(l.map((x) => label(x.d.vente)));
  const aConf = ds.filter((x) => x.s.cle === "planifiee" && x.s.passee);
  const prets = ctl.filter((c) => c.statut === "pret"), incomplets = ctl.filter((c) => c.statut === "a_completer");
  const nb = (n, s, p) => `${n} ${n > 1 ? p || s + "s" : s}`;
  const it = (ok, txt, h, ton) => (ok ? { txt, h, ton } : null);

  const direction = () => [
    it(data.accesEnAttente, `${nb(data.accesEnAttente, "accès")} à valider dans l'appli`, "/#equipe", "bad"),
    it(cle("refus").length, `Financement refusé : ${noms(cle("refus"))}`, "/#dossiers/attente", "bad"),
    TE.financementsEnEtude != null ? it(TE.financementsEnEtude, `${nb(TE.financementsEnEtude, "financement")} en étude (tableur)`, "/#dossiers/attente", "warn")
      : it(cle("fin").length, `Financement à confirmer : ${noms(cle("fin"))}`, "/#dossiers/attente", "warn"),
    it(aConf.length, `Pose passée à confirmer : ${noms(aConf)}`, "/#dossiers/aposer", "warn"),
    TP.aPlanifier != null ? it(TP.aPlanifier, `${nb(TP.aPlanifier, "pose")} à planifier (tableur)`, "/#dossiers/aposer", "info")
      : it(cle("pose").length, `Pose à planifier : ${noms(cle("pose"))}`, "/#dossiers/aposer", "info"),
    TE.aFacturer != null ? it(TE.aFacturer, `${nb(TE.aFacturer, "dossier")} à facturer (tableur)`, "/#dossiers/pose", "warn")
      : it(cle("encaisser").length, `Chantier posé à encaisser : ${noms(cle("encaisser"))}`, "/#dossiers/pose", "warn"),
    it(TP.sav, `${nb(TP.sav || 0, "SAV")} en cours (tableur)`, "/#fil/poses", "bad"),
    it(prets.length, `Dossier papier prêt à récupérer : ${R_liste(prets.map((c) => c.client))}`, "/#controle/liste", "info"),
    it(incomplets.length, `Dossier papier incomplet : ${R_liste(incomplets.map((c) => `${c.client} (${R_prenom(c.vendeur_nom)})`))}`, "/#controle/liste", "warn"),
  ];
  const pose = () => [
    it(aConf.length, `Pose passée à confirmer : ${noms(aConf)}`, "/#dossiers/aposer", "warn"),
    TP.aPlanifier != null ? it(TP.aPlanifier, `${nb(TP.aPlanifier, "pose")} à planifier (tableur)`, "/#dossiers/aposer", "info")
      : it(cle("pose").length, `Pose à planifier : ${noms(cle("pose"))}`, "/#dossiers/aposer", "info"),
    it(prets.length, `Dossier papier prêt à récupérer : ${R_liste(prets.map((c) => c.client))}`, "/#controle/liste", "info"),
    it(TP.sav, `${nb(TP.sav || 0, "SAV")} en cours (tableur)`, "/#fil/poses", "bad"),
  ];
  const vendeur = (email) => {
    const mes = ds.filter((x) => R_vendeurs(x.d.vente).some(([em]) => em === email));
    const refus = cle("refus", mes), fin = cle("fin", mes).filter((x) => x.s.jours >= R_JOURS_FIN);
    const prov = mes.filter((x) => R_provisoire(x.d.vente) && !["annule", "fini"].includes(x.s.cle));
    const manq = incomplets.filter((c) => c.vendeur_email === email);
    const manqTxt = manq.length === 1 && manq[0].manquants.length
      ? `Pièces manquantes pour ${manq[0].client} : ${R_liste(manq[0].manquants, 3)}`
      : `Pièces manquantes : ${R_liste(manq.map((c) => `${c.client}${c.manquants.length ? ` (${c.manquants.length})` : ""}`))}`;
    return [
      it(refus.length, `Financement refusé : ${noms(refus)}. Trouve une autre solution avec le client`, "/#dossiers/attente", "bad"),
      it(manq.length, manqTxt, "/#controle/liste", "warn"),
      it(fin.length, `Financement en attente depuis ${Math.max(0, ...fin.map((x) => x.s.jours))} jours : ${noms(fin)}`, "/#dossiers/attente", "warn"),
      it(prov.length, `Nom du client à compléter : ${nb(prov.length, "vente")}`, "/#dossiers", "info"),
    ];
  };
  return (data.users || []).map((u) => {
    const items = (u.role === "admin" ? direction() : u.role === "pose" ? pose() : vendeur(u.email)).filter(Boolean);
    return { ...u, items };
  });
}
// Texte de la notification
function R_message(items) {
  const titre = items.length === 1 ? "1 point à traiter ce matin" : `${items.length} points à traiter ce matin`;
  return { title: titre, body: items.map((i) => "• " + i.txt).join("\n"), tag: "rappel", url: (items[0] && items[0].h) || "/#accueil" };
}

// Date et heure à Paris (le serveur Cloudflare tourne en heure UTC)
function parisNow() {
  const f = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" });
  const p = Object.fromEntries(f.formatToParts(new Date()).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, h: +p.hour };
}
async function calculRappels(env) {
  const [ev, us, acc, ctl, st] = await Promise.all([
    env.DB.prepare("SELECT id, type, client, montant, organisme, date_evt, commentaire, vendeur_email, vendeur_nom, cree_le, vendeurs FROM events WHERE client IS NOT NULL AND client != '' AND type IN ('vente','annulation','financement_ok','financement_refus','pose_planifiee','pose_terminee','facturation','encaissement')").all(),
    env.DB.prepare("SELECT u.email, u.nom, u.role, u.rappel_notif, (SELECT COUNT(*) FROM subs s WHERE s.email = u.email) AS appareils FROM users u WHERE u.role IN ('admin','vendeur','apporteur','pose') ORDER BY u.nom").all(),
    env.DB.prepare("SELECT COUNT(*) AS n FROM sessions WHERE statut = 'attente'").first(),
    env.DB.prepare("SELECT id, client, statut, manquants, vendeur_email, vendeur_nom FROM controles WHERE statut IN ('a_completer','pret')").all(),
    env.DB.prepare("SELECT valeur FROM config WHERE cle = 'stats'").first(),
  ]);
  let stats = null;
  try { stats = st ? JSON.parse(st.valeur) : null; } catch (e) {}
  return R_calcul({ events: ev.results, users: us.results, accesEnAttente: (acc && acc.n) || 0, controles: ctl.results, stats, auj: parisNow().date, now: Date.now() });
}
// Envoie le rappel de chacun. emails : seulement ces personnes (bouton « m'envoyer mes rappels »)
async function envoyerRappels(env, { emails = null, auto = false } = {}) {
  const liste = await calculRappels(env);
  const cibles = liste.filter((u) => u.items.length && (emails ? emails.includes(u.email) : u.rappel_notif !== 0));
  const details = await Promise.all(cibles.map(async (u) => {
    const msg = R_message(u.items);
    const n = await notify(env, [u.email], msg);
    await env.DB.prepare("INSERT INTO rappels (email, nom, titre, corps, appareils, auto, cree_le) VALUES (?, ?, ?, ?, ?, ?, ?)")
      .bind(u.email, u.nom, msg.title, msg.body, n, auto ? 1 : 0, nowSQL()).run();
    return { email: u.email, nom: u.nom, points: u.items.length, recu: n > 0 };
  }));
  await env.DB.prepare("DELETE FROM rappels WHERE cree_le < ?").bind(new Date(Date.now() - 90 * 864e5).toISOString().replace("T", " ").slice(0, 19)).run();
  return { envoyes: details.filter((d) => d.recu).length, sansAppareil: details.filter((d) => !d.recu).map((d) => d.nom || d.email), details };
}
// Tâche planifiée : du lundi au vendredi à 8h30, heure de Paris (deux horaires UTC pour l'heure d'été et d'hiver)
async function rappelsDuMatin(env) {
  if (!env.DB) return;
  await ensureSchema(env.DB);
  const p = parisNow();
  if (p.h !== 8) return;
  const deja = await env.DB.prepare("SELECT valeur FROM config WHERE cle = 'rappels_auto'").first();
  if (deja && deja.valeur === p.date) return;
  await env.DB.prepare("INSERT OR REPLACE INTO config (cle, valeur) VALUES ('rappels_auto', ?)").bind(p.date).run();
  await envoyerRappels(env, { auto: true });
}

Object.assign(routes, {
  "GET /api/rappels": async ({ url, env, me }) => {
    const liste = await calculRappels(env);
    const moi = liste.find((u) => u.email === me.email);
    const out = { mes: moi ? moi.items : [], rappel_notif: me.rappel_notif };
    if (me.role === "admin" && url.searchParams.get("equipe")) {
      out.equipe = liste.map(({ email, nom, role, rappel_notif, appareils, items }) => ({ email, nom, role, rappel_notif, appareils, items }));
      const [h, d] = await Promise.all([
        env.DB.prepare("SELECT nom, titre, appareils, auto, cree_le FROM rappels ORDER BY id DESC LIMIT 20").all(),
        env.DB.prepare("SELECT valeur FROM config WHERE cle = 'rappels_auto'").first(),
      ]);
      out.historique = h.results;
      out.dernierAuto = d ? d.valeur : null;
    }
    return json(out);
  },
  "POST /api/rappels": async ({ req, env, me }) => {
    const b = await readBody(req);
    if (b.cible === "equipe") {
      if (me.role !== "admin") return err("Réservé à la direction.", 403);
      return json({ ok: true, ...(await envoyerRappels(env)) });
    }
    const r = await envoyerRappels(env, { emails: [me.email] });
    if (!r.details.length) return json({ ok: true, rien: true });
    if (!r.envoyes) return err("Aucun appareil abonné pour ton compte : active d'abord les notifications ici.");
    return json({ ok: true, ...r });
  },
});

/* ================= Point d'entrée ================= */
export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (ICONES[url.pathname]) return new Response(Uint8Array.from(atob(ICONES[url.pathname]), (c) => c.charCodeAt(0)), { headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=86400" } });
    // Brief du lundi (brief.json, brief-du-lundi.pdf, brief-01.jpg…) : réservé aux personnes connectées à l'appli
    if (url.pathname === "/brief.json" || url.pathname.startsWith("/brief-")) {
      if (!env.DB) return new Response("Base de données non reliée.", { status: 503 });
      await ensureSchema(env.DB);
      const me = await getSession(req, env);
      if (!me || !actif(me)) return new Response("Connecte-toi d'abord à l'appli Groupe Elevance.", { status: 401, headers: { "Content-Type": "text/plain; charset=utf-8" } });
      const r = await env.ASSETS.fetch(req);
      const h = new Headers(r.headers); h.set("Cache-Control", "private, no-cache");
      return new Response(r.body, { status: r.status, headers: h });
    }
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(req);
    try {
      if (url.pathname === "/api/pvgis") return await pvgis(url);
      if (!env.DB) return err("Base de données non reliée (liaison « DB » manquante dans Cloudflare).", 503);
      if (req.method !== "GET") {
        const o = req.headers.get("Origin");
        if (o && o !== url.origin) return err("Origine refusée.", 403);
      }
      await ensureSchema(env.DB);
      const key = `${req.method} ${url.pathname}`;
      const h = routes[key];
      if (!h) return err("Introuvable.", 404);
      let me = null;
      if (!PUBLIC.has(key)) {
        me = await getSession(req, env);
        if (!me) return err("Connexion nécessaire.", 401);
        if (!EN_ATTENTE_OK.has(key) && !actif(me)) return err("Ton accès n'est pas encore validé.", 403);
      }
      return await h({ req, env, ctx, url, me });
    } catch (e) {
      return err("Erreur du serveur : " + (e && e.message ? e.message : e), 500);
    }
  },
  // Rappels du matin (horaires dans wrangler.toml)
  async scheduled(event, env, ctx) {
    ctx.waitUntil(rappelsDuMatin(env));
  },
};
