import { CryptoService } from "./crypto.service";

const TEST_KEY = "a".repeat(64); // 64 hex chars = 32 bytes

describe("CryptoService", () => {
  let cryptoService: CryptoService;

  beforeAll(() => {
    process.env["ENCRYPTION_KEY"] = TEST_KEY;
    cryptoService = new CryptoService();
  });

  it("deve encriptar e decriptar corretamente", () => {
    const plaintext = "sk-abc123-def456-ghi789-secret-api-key";
    const encrypted = cryptoService.encrypt(plaintext);
    expect(encrypted).not.toBe(plaintext);
    expect(encrypted.length).toBeGreaterThan(0);

    const decrypted = cryptoService.decrypt(encrypted);
    expect(decrypted).toBe(plaintext);
  });

  it("deve produzir ciphertexts diferentes para o mesmo plaintext (IV aleatorio)", () => {
    const plaintext = "immutable-secret";
    const a = cryptoService.encrypt(plaintext);
    const b = cryptoService.encrypt(plaintext);
    expect(a).not.toBe(b);
  });

  it("deve lidar com strings vazias", () => {
    const encrypted = cryptoService.encrypt("");
    const decrypted = cryptoService.decrypt(encrypted);
    expect(decrypted).toBe("");
  });

  it("deve lidar com caracteres unicode", () => {
    const plaintext = "chave-com-acentos-ção-ñ-ü";
    const encrypted = cryptoService.encrypt(plaintext);
    const decrypted = cryptoService.decrypt(encrypted);
    expect(decrypted).toBe(plaintext);
  });

  it("deve rejeitar ciphertext corrompido (tamper detection via GCM)", () => {
    const encrypted = cryptoService.encrypt("segredo-do-banco");
    const buf = Buffer.from(encrypted, "base64");
    // Corrompe um byte no ciphertext (apos IV e auth tag)
    if (buf.length > 33) {
      buf[33] = buf[33] ^ 0xff;
    }
    const tampered = buf.toString("base64");
    expect(() => cryptoService.decrypt(tampered)).toThrow();
  });

  it("deve rejeitar ENCRYPTION_KEY com comprimento invalido", () => {
    delete process.env["ENCRYPTION_KEY"];
    process.env["ENCRYPTION_KEY"] = "too-short";
    expect(() => new CryptoService()).toThrow("ENCRYPTION_KEY must be 64 hex characters");
  });

  it("deve rejeitar ENCRYPTION_KEY ausente", () => {
    delete process.env["ENCRYPTION_KEY"];
    expect(() => new CryptoService()).toThrow("ENCRYPTION_KEY environment variable is not set");
  });

  afterAll(() => {
    process.env["ENCRYPTION_KEY"] = TEST_KEY;
  });
});
