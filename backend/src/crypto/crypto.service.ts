import { Injectable, Logger } from "@nestjs/common";
import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
} from "node:crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 16;
const AUTH_TAG_LENGTH = 16;

/**
 * AES-256-GCM encryption for sensitive data at rest (apiKey, secrets).
 *
 * Format: iv (16 bytes) || auth tag (16 bytes) || ciphertext, all base64-encoded.
 * The encryption key is a 256-bit (32-byte) hex-encoded env var ENCRYPTION_KEY.
 */
@Injectable()
export class CryptoService {
  private readonly logger = new Logger(CryptoService.name);
  private readonly key: Buffer;

  constructor() {
    const hexKey = process.env["ENCRYPTION_KEY"];
    if (!hexKey) {
      const message =
        "ENCRYPTION_KEY environment variable is not set. " +
        "Generate one with: openssl rand -hex 32";
      this.logger.error(message);
      throw new Error(message);
    }
    if (hexKey.length !== 64) {
      throw new Error(
        `ENCRYPTION_KEY must be 64 hex characters (256 bits), got ${hexKey.length}`
      );
    }
    this.key = Buffer.from(hexKey, "hex");
  }

  encrypt(plaintext: string): string {
    const iv = randomBytes(IV_LENGTH);
    const cipher = createCipheriv(ALGORITHM, this.key, iv);
    const encrypted = Buffer.concat([
      cipher.update(plaintext, "utf8"),
      cipher.final(),
    ]);
    const authTag = cipher.getAuthTag();
    return Buffer.concat([iv, authTag, encrypted]).toString("base64");
  }

  decrypt(ciphertext: string): string {
    const buf = Buffer.from(ciphertext, "base64");
    const iv = buf.subarray(0, IV_LENGTH);
    const authTag = buf.subarray(IV_LENGTH, IV_LENGTH + AUTH_TAG_LENGTH);
    const encrypted = buf.subarray(IV_LENGTH + AUTH_TAG_LENGTH);
    const decipher = createDecipheriv(ALGORITHM, this.key, iv);
    decipher.setAuthTag(authTag);
    return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString(
      "utf8"
    );
  }
}
