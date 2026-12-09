const test = require('node:test');
const assert = require('node:assert/strict');
const Vault = require('../js/crypto.js');

const TEXT = JSON.stringify({ sins: [{ description: 'Zażółć gęślą jaźń <b>' }], confessions: [] });

test('WebCrypto is available in Node, as in the browser', () => {
    assert.equal(Vault.isAvailable(), true);
});

test('encrypt then unlock with the same password gives the same text', async () => {
    const vaultKey = await Vault.createKey('1234');
    const payload = await Vault.encrypt(vaultKey, TEXT);
    const cipherBytes = Buffer.from(payload.data, 'base64').toString('latin1');
    assert.ok(!cipherBytes.includes('description'), 'ciphertext must not contain the plain text');
    assert.equal(payload.iterations, 600000);

    const { plaintext, vaultKey: reusedKey } = await Vault.unlock('1234', payload);
    assert.equal(plaintext, TEXT);

    // The key from unlock encrypts later saves that the same password can open.
    const next = await Vault.encrypt(reusedKey, 'next save');
    assert.equal((await Vault.unlock('1234', next)).plaintext, 'next save');
});

test('a wrong password fails', async () => {
    const payload = await Vault.encrypt(await Vault.createKey('1234'), TEXT);
    await assert.rejects(Vault.unlock('1235', payload));
});

test('a changed ciphertext fails instead of giving wrong data', async () => {
    const payload = await Vault.encrypt(await Vault.createKey('1234'), TEXT);
    const bytes = Buffer.from(payload.data, 'base64');
    bytes[0] ^= 1;
    await assert.rejects(Vault.unlock('1234', { ...payload, data: bytes.toString('base64') }));
});

test('each save uses a new IV, and each new key a new salt', async () => {
    const vaultKey = await Vault.createKey('1234');
    const first = await Vault.encrypt(vaultKey, TEXT);
    const second = await Vault.encrypt(vaultKey, TEXT);
    assert.notEqual(first.iv, second.iv);
    assert.notEqual(first.data, second.data);
    assert.equal(first.salt, second.salt);
    const other = await Vault.encrypt(await Vault.createKey('1234'), TEXT);
    assert.notEqual(other.salt, first.salt);
});

test('a later save keeps the iteration count the key was made with', async () => {
    const payload = await Vault.encrypt(await Vault.createKey('1234', 1000), TEXT);
    assert.equal(payload.iterations, 1000);
    const { vaultKey } = await Vault.unlock('1234', payload);
    const resaved = await Vault.encrypt(vaultKey, 'after unlock');
    assert.equal(resaved.iterations, 1000);
    assert.equal((await Vault.unlock('1234', resaved)).plaintext, 'after unlock');
});
