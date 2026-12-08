// Generates the Rafeeq document-signing key (ECDSA P-256) and writes the
// PRIVATE key, as a JWK, to stdout, for piping straight into the Worker secret:
//
//   node scripts/rafeeq-sign-key.mjs | npx wrangler secret put RAFEEQ_SIGN_KEY
//
// Nothing is written to disk. Running it again rotates the key: documents signed
// with the old key will then show as "doesn't match" on the verify page.
const { privateKey } = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
const jwk = await crypto.subtle.exportKey('jwk', privateKey);
process.stdout.write(JSON.stringify({ kty: jwk.kty, crv: jwk.crv, x: jwk.x, y: jwk.y, d: jwk.d }));
