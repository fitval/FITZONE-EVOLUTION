// Envoi de notifications « web push » sans bibliothèque externe (Web Crypto de Deno).
// - Chiffrement du contenu : RFC 8291 (aes128gcm). Apple, Google et Mozilla ne voient
//   que des octets chiffrés ; seul le téléphone ou le navigateur destinataire peut lire.
// - Identification du serveur : RFC 8292 (VAPID), jeton signé en ES256.
// Clés : VAPID_PUBLIC_KEY (65 octets, base64url, publique, aussi dans les pages)
//        VAPID_PRIVATE_KEY (32 octets « d », base64url, secret Supabase uniquement).

export type Abonnement = { endpoint: string; p256dh: string; auth: string };

const enc = new TextEncoder();
// Octets sur un ArrayBuffer ordinaire (ce que Web Crypto attend)
type Octets = Uint8Array<ArrayBuffer>;
const octets = (s: string): Octets => new Uint8Array(enc.encode(s));

export function b64uEncode(buf: ArrayBuffer | Uint8Array): string {
  const b = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = "";
  for (const x of b) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function b64uDecode(s: string): Octets {
  const t = s.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(t + "=".repeat((4 - (t.length % 4)) % 4));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function concat(...parts: Uint8Array[]): Octets {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

async function hkdf(salt: Octets, ikm: Octets, info: Octets, n: number): Promise<Octets> {
  const cle = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, cle, n * 8);
  return new Uint8Array(bits);
}

// Contenu chiffré pour un abonnement (un seul bloc, rs = 4096).
export async function chiffrer(contenu: Uint8Array, p256dh: string, auth: string): Promise<Octets> {
  const uaPublic = b64uDecode(p256dh);
  const authSecret = b64uDecode(auth);
  const cleUA = await crypto.subtle.importKey("raw", uaPublic, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const ephemere = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]) as CryptoKeyPair;
  const asPublic = new Uint8Array(await crypto.subtle.exportKey("raw", ephemere.publicKey));
  const secretECDH = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: cleUA }, ephemere.privateKey, 256));

  const ikm = await hkdf(authSecret, secretECDH, concat(octets("WebPush: info\0"), uaPublic, asPublic), 32);
  const sel = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(sel, ikm, octets("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(sel, ikm, octets("Content-Encoding: nonce\0"), 12);

  const cleAES = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const clair = concat(contenu, new Uint8Array([2])); // 0x02 : dernier (et seul) bloc
  const chiffre = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, cleAES, clair));

  const rs = new Uint8Array([0, 0, 16, 0]); // 4096
  return concat(sel, rs, new Uint8Array([asPublic.length]), asPublic, chiffre);
}

// Jeton VAPID pour l'origine du service de notification (valable 12 h).
export async function jetonVapid(endpoint: string, publique: string, privee: string, sujet: string): Promise<string> {
  const pub = b64uDecode(publique);
  const jwk: JsonWebKey = {
    kty: "EC",
    crv: "P-256",
    d: privee,
    x: b64uEncode(pub.slice(1, 33)),
    y: b64uEncode(pub.slice(33, 65)),
    ext: true,
  };
  const cle = await crypto.subtle.importKey("jwk", jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const entete = b64uEncode(enc.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const corps = b64uEncode(enc.encode(JSON.stringify({
    aud: new URL(endpoint).origin,
    exp: Math.floor(Date.now() / 1000) + 12 * 3600,
    sub: sujet,
  })));
  const signature = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, cle, octets(entete + "." + corps));
  return entete + "." + corps + "." + b64uEncode(signature);
}

// Envoie une notification. Renvoie le statut HTTP du service (201 = acceptée ;
// 404 / 410 = abonnement expiré, à supprimer).
export async function envoyerPush(
  ab: Abonnement,
  donnees: Record<string, unknown>,
  vapid: { publique: string; privee: string; sujet: string },
): Promise<number> {
  const corps = await chiffrer(enc.encode(JSON.stringify(donnees)), ab.p256dh, ab.auth);
  const jwt = await jetonVapid(ab.endpoint, vapid.publique, vapid.privee, vapid.sujet);
  const ctl = new AbortController();
  const minuterie = setTimeout(() => ctl.abort(), 10000);
  try {
    const res = await fetch(ab.endpoint, {
      method: "POST",
      headers: {
        "Content-Encoding": "aes128gcm",
        "Content-Type": "application/octet-stream",
        "TTL": "86400",
        "Urgency": "high",
        "Authorization": `vapid t=${jwt}, k=${vapid.publique}`,
      },
      body: corps,
      signal: ctl.signal,
    });
    await res.body?.cancel();
    return res.status;
  } finally {
    clearTimeout(minuterie);
  }
}
