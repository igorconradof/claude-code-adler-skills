import { Test, type TestingModule } from "@nestjs/testing";
import { mockDeep, type DeepMockProxy } from "jest-mock-extended";
import { IdempotencyService } from "./idempotency.service";
import { PrismaService } from "../../prisma/prisma.service";

describe("IdempotencyService", () => {
  let service: IdempotencyService;
  let prismaMock: DeepMockProxy<PrismaService>;

  const orgId = "org-1";
  const key = "idem-key-abc";
  const statusCode = 201;
  const body = { id: "v-1", name: "test" };

  beforeEach(async () => {
    prismaMock = mockDeep<PrismaService>();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IdempotencyService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get<IdempotencyService>(IdempotencyService);
  });

  describe("find", () => {
    it("returns cached response when record exists and is not expired", async () => {
      const futureDate = new Date(Date.now() + 3600_000);
      prismaMock.idempotencyRecord.findUnique.mockResolvedValue({
        id: "rec-1",
        statusCode: 201,
        responseJson: JSON.stringify(body),
        expiresAt: futureDate,
      } as never);

      const result = await service.find(key, orgId);

      expect(result).toEqual({ statusCode: 201, body });
      expect(prismaMock.idempotencyRecord.findUnique).toHaveBeenCalledWith({
        where: { organizationId_key: { organizationId: orgId, key } },
        select: { id: true, statusCode: true, responseJson: true, expiresAt: true },
      });
    });

    it("returns null when no record is found", async () => {
      prismaMock.idempotencyRecord.findUnique.mockResolvedValue(null);

      const result = await service.find(key, orgId);

      expect(result).toBeNull();
    });

    it("returns null and cleans up when record is expired", async () => {
      const pastDate = new Date(Date.now() - 3600_000);
      prismaMock.idempotencyRecord.findUnique.mockResolvedValue({
        id: "rec-1",
        statusCode: 201,
        responseJson: JSON.stringify(body),
        expiresAt: pastDate,
      } as never);
      prismaMock.idempotencyRecord.delete.mockResolvedValue({} as never);

      const result = await service.find(key, orgId);

      expect(result).toBeNull();
      expect(prismaMock.idempotencyRecord.delete).toHaveBeenCalledWith({
        where: { id: "rec-1" },
      });
    });

    it("returns null when JSON parse fails (corrupted data)", async () => {
      const futureDate = new Date(Date.now() + 3600_000);
      prismaMock.idempotencyRecord.findUnique.mockResolvedValue({
        id: "rec-1",
        statusCode: 200,
        responseJson: "not-valid-json{{{",
        expiresAt: futureDate,
      } as never);

      const result = await service.find(key, orgId);

      expect(result).toBeNull();
    });
  });

  describe("store", () => {
    it("creates a new idempotency record with correct fields", async () => {
      prismaMock.idempotencyRecord.create.mockResolvedValue({
        id: "rec-1",
      } as never);

      await service.store(key, orgId, statusCode, body);

      expect(prismaMock.idempotencyRecord.create).toHaveBeenCalledWith({
        data: {
          organizationId: orgId,
          key,
          statusCode,
          responseJson: JSON.stringify(body),
          expiresAt: expect.any(Date) as Date,
        },
      });
    });

    it("silently ignores P2002 unique constraint violation", async () => {
      const p2002Error = Object.assign(new Error("Unique constraint"), {
        code: "P2002",
      });
      prismaMock.idempotencyRecord.create.mockRejectedValue(p2002Error);

      await expect(
        service.store(key, orgId, statusCode, body),
      ).resolves.toBeUndefined();
    });

    it("rethrows non-P2002 Prisma errors", async () => {
      const otherError = Object.assign(new Error("Connection lost"), {
        code: "P2024",
      });
      prismaMock.idempotencyRecord.create.mockRejectedValue(otherError);

      await expect(
        service.store(key, orgId, statusCode, body),
      ).rejects.toThrow("Connection lost");
    });

    it("rethrows errors without a code property", async () => {
      const plainError = new Error("Unexpected failure");
      prismaMock.idempotencyRecord.create.mockRejectedValue(plainError);

      await expect(
        service.store(key, orgId, statusCode, body),
      ).rejects.toThrow("Unexpected failure");
    });
  });
});
