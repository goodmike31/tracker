// Optional local encryption with the browser's WebCrypto: PBKDF2-SHA-256 derives an AES-GCM-256 key
// from the user's password. The key lives only in memory. A wrong password or a changed ciphertext
// makes decryption fail (AES-GCM checks integrity), so bad data is never shown as real data.
const Vault = (() => {
    const FORMAT_VERSION = 1;
    const ITERATIONS = 600000;
    const SALT_BYTES = 16;
    const IV_BYTES = 12;
    const MINIMUM_PASSWORD_LENGTH = 4;

    function webCrypto() {
        return typeof globalThis !== 'undefined' ? globalThis.crypto : undefined;
    }

    // Not available on file:// pages or in old browsers; the UI hides the option then.
    function isAvailable() {
        const cryptoApi = webCrypto();
        return Boolean(cryptoApi && cryptoApi.subtle && cryptoApi.getRandomValues);
    }

    function toBase64(bytes) {
        let binary = '';
        bytes.forEach(byte => { binary += String.fromCharCode(byte); });
        return btoa(binary);
    }

    function fromBase64(text) {
        return Uint8Array.from(atob(text), character => character.charCodeAt(0));
    }

    function randomBytes(count) {
        return webCrypto().getRandomValues(new Uint8Array(count));
    }

    async function deriveKey(password, salt, iterations = ITERATIONS) {
        const subtle = webCrypto().subtle;
        const material = await subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
        return subtle.deriveKey(
            { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
            material,
            { name: 'AES-GCM', length: 256 },
            false,
            ['encrypt', 'decrypt'],
        );
    }

    // A new key with a new random salt, for turning encryption on.
    // The iteration count is stored with the key, so later saves record the count the key was made with.
    async function createKey(password, iterations = ITERATIONS) {
        const salt = randomBytes(SALT_BYTES);
        return { key: await deriveKey(password, salt, iterations), salt, iterations };
    }

    // Every call uses a fresh random IV, so the same text never gives the same ciphertext.
    async function encrypt(vaultKey, plaintext) {
        const iv = randomBytes(IV_BYTES);
        const data = await webCrypto().subtle.encrypt({ name: 'AES-GCM', iv }, vaultKey.key, new TextEncoder().encode(plaintext));
        return {
            version: FORMAT_VERSION,
            iterations: vaultKey.iterations,
            salt: toBase64(vaultKey.salt),
            iv: toBase64(iv),
            data: toBase64(new Uint8Array(data)),
        };
    }

    // Returns {plaintext, vaultKey}; the key is reused for later saves. Throws on a wrong password.
    async function unlock(password, payload) {
        const salt = fromBase64(payload.salt);
        const iterations = payload.iterations || ITERATIONS;
        const key = await deriveKey(password, salt, iterations);
        const data = await webCrypto().subtle.decrypt({ name: 'AES-GCM', iv: fromBase64(payload.iv) }, key, fromBase64(payload.data));
        return { plaintext: new TextDecoder().decode(data), vaultKey: { key, salt, iterations } };
    }

    return { ITERATIONS, MINIMUM_PASSWORD_LENGTH, isAvailable, createKey, encrypt, unlock };
})();

if (typeof module !== 'undefined') module.exports = Vault;
