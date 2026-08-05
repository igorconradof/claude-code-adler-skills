import { Injectable, Logger } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";

/** Default TTL for idempotency records: 24 hours. */
const DEFAULT_TTL_MS = 24 * 60 * 60 * 1000;

export interface CachedResponse {
  statusCode: number;
  body: unknown;
}

@Injectable()
export class IdempotencyService {
  private readonly logger = new Logger(IdempotencyService.name);
  private readonly ttlMs: number;

  constructor(private readonly prisma: PrismaService) {
    this.ttlMs = process.env["IDEMPOTENCY_TTL_MS"]
      ? parseInt(process.env["IDEMPOTENCY_TTL_MS"], 10)
      : DEFAULT_TTL_MS;
  }

  /**
   * Looks up a previously stored idempotency record.
   * Returns the cached response if the key is found and not expired, null otherwise.
   */
  async find(key: string, organizationId: string): Promise<CachedResponse | null> {
    const record = await this.prisma.idempotencyRecord.findUnique({
      where: {
        organizationId_key: {
          organizationId,
          key,
        },
      },
      select: { id: true, statusCode: true, responseJson: true, expiresAt: true },
    });

    if (!record) return null;

    // Expired records should be treated as not found
    if (record.expiresAt <= new Date()) {
      // Best-effort cleanup of expired records
      this.prisma.idempotencyRecord
        .delete({ where: { id: record.id } })
        .catch(() => {}); // ignore cleanup errors
      return null;
    }

    try {
      const body = JSON.parse(record.responseJson) as unknown;
      return { statusCode: record.statusCode, body };
    } catch {
      this.logger.warn(`Failed to parse stored response for key: ${key}`);
      return null;
    }
  }

  /**
   * Stores a new idempotency record with the given response.
   * The record expires after the configured TTL (default 24h).
   */
  async store(
    key: string,
    organizationId: string,
    statusCode: number,
    body: unknown,
  ): Promise<void> {
    const expiresAt = new Date(Date.now() + this.ttlMs);

    try {
      await this.prisma.idempotencyRecord.create({
        data: {
          organizationId,
          key,
          statusCode,
          responseJson: JSON.stringify(body),
          expiresAt,
        },
      });
    } catch (error: unknown) {
      // If a concurrent request already stored this key, ignore the duplicate
      // (unique constraint on [organizationId, key])
      const prismaError = error as { code?: string };
      if (prismaError.code === "P2002") {
        this.logger.debug(
          `Idempotency key ${key} already stored by concurrent request`,
        );
        return;
      }
      throw error;
    }
  }
}
