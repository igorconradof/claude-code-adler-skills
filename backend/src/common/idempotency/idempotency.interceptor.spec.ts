import { Test, type TestingModule } from "@nestjs/testing";
import { mockDeep, type DeepMockProxy } from "jest-mock-extended";
import { of, throwError } from "rxjs";
import type { ExecutionContext, CallHandler } from "@nestjs/common";
import type { Response } from "express";
import { IdempotencyInterceptor } from "./idempotency.interceptor";
import { IdempotencyService } from "./idempotency.service";

describe("IdempotencyInterceptor", () => {
  let interceptor: IdempotencyInterceptor;
  let idempotencyServiceMock: DeepMockProxy<IdempotencyService>;

  const orgId = "org-1";

  beforeEach(async () => {
    idempotencyServiceMock = mockDeep<IdempotencyService>();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IdempotencyInterceptor,
        { provide: IdempotencyService, useValue: idempotencyServiceMock },
      ],
    }).compile();

    interceptor = module.get<IdempotencyInterceptor>(IdempotencyInterceptor);
  });

  // Helper to create a minimal mock ExecutionContext
  function mockContext(
    headers: Record<string, string> = {},
    user: Record<string, unknown> | null = {
      sub: "user-1",
      organizationId: orgId,
    },
    responseStatus = 200,
  ): ExecutionContext {
    const req = {
      headers: { ...headers },
      user,
    };

    let _status = responseStatus;
    const res = {
      statusCode: _status,
      status: (code: number) => {
        _status = code;
        return res;
      },
    } as unknown as Response;

    return {
      switchToHttp: () => ({
        getRequest: () => req,
        getResponse: () => res,
      }),
      getHandler: () => ({}),
      getClass: () => ({}),
      getType: () => "http",
      getArgs: () => [],
    } as unknown as ExecutionContext;
  }

  // Helper to create a mock CallHandler
  function mockHandler<T>(value: T): CallHandler<T> {
    return {
      handle: () => of(value),
    };
  }

  describe("pass-through (no idempotency)", () => {
    it("passes through when X-Idempotency-Key header is absent", (done) => {
      const ctx = mockContext({});
      const handler = mockHandler({ result: "ok" });

      interceptor.intercept(ctx, handler).subscribe({
        next: (value) => {
          expect(value).toEqual({ result: "ok" });
          expect(idempotencyServiceMock.find).not.toHaveBeenCalled();
        },
        complete: () => done(),
      });
    });

    it("passes through when no authenticated user exists", (done) => {
      const ctx = mockContext(
        { "x-idempotency-key": "key-1" },
        null, // no user
      );
      const handler = mockHandler({ result: "ok" });

      interceptor.intercept(ctx, handler).subscribe({
        next: (value) => {
          expect(value).toEqual({ result: "ok" });
          expect(idempotencyServiceMock.find).not.toHaveBeenCalled();
        },
        complete: () => done(),
      });
    });

    it("passes through when user has no organizationId", (done) => {
      const ctx = mockContext(
        { "x-idempotency-key": "key-1" },
        { sub: "user-1" }, // no organizationId
      );
      const handler = mockHandler({ result: "ok" });

      interceptor.intercept(ctx, handler).subscribe({
        next: (value) => {
          expect(value).toEqual({ result: "ok" });
          expect(idempotencyServiceMock.find).not.toHaveBeenCalled();
        },
        complete: () => done(),
      });
    });
  });

  describe("cache hit", () => {
    it("returns cached response without calling the handler", (done) => {
      const ctx = mockContext({ "x-idempotency-key": "key-1" });
      const cachedBody = { id: "v-1", status: "APPROVED" };
      idempotencyServiceMock.find.mockResolvedValue({
        statusCode: 201,
        body: cachedBody,
      });

      // A handler that should never be called
      const handler: CallHandler = {
        handle: () => {
          throw new Error("Handler should not have been called");
        },
      };

      interceptor.intercept(ctx, handler).subscribe({
        next: (value) => {
          expect(value).toEqual(cachedBody);
          expect(idempotencyServiceMock.find).toHaveBeenCalledWith("key-1", orgId);
        },
        complete: () => done(),
      });
    });
  });

  describe("cache miss — execute handler and store", () => {
    it("executes handler when no cached record exists", (done) => {
      const ctx = mockContext({ "x-idempotency-key": "key-2" });
      const freshResult = { id: "v-2", name: "new" };
      idempotencyServiceMock.find.mockResolvedValue(null);
      idempotencyServiceMock.store.mockResolvedValue(undefined);

      const handler = mockHandler(freshResult);

      interceptor.intercept(ctx, handler).subscribe({
        next: (value) => {
          expect(value).toEqual(freshResult);
          expect(idempotencyServiceMock.find).toHaveBeenCalledWith("key-2", orgId);
          expect(idempotencyServiceMock.store).toHaveBeenCalledWith(
            "key-2",
            orgId,
            200,
            freshResult,
          );
        },
        complete: () => done(),
      });
    });

    it("does NOT store the response when handler throws an error", (done) => {
      const ctx = mockContext({ "x-idempotency-key": "key-3" });
      idempotencyServiceMock.find.mockResolvedValue(null);

      const handler: CallHandler = {
        handle: () => throwError(() => new Error("Business error")),
      };

      interceptor.intercept(ctx, handler).subscribe({
        error: (err: Error) => {
          expect(err.message).toBe("Business error");
          expect(idempotencyServiceMock.store).not.toHaveBeenCalled();
          done();
        },
      });
    });
  });

  describe("lookup failure — fall through", () => {
    it("executes handler when idempotency lookup throws", (done) => {
      const ctx = mockContext({ "x-idempotency-key": "key-4" });
      const fallbackResult = { result: "processed anyway" };
      idempotencyServiceMock.find.mockRejectedValue(
        new Error("DB connection lost"),
      );
      const handler = mockHandler(fallbackResult);

      interceptor.intercept(ctx, handler).subscribe({
        next: (value) => {
          expect(value).toEqual(fallbackResult);
          expect(idempotencyServiceMock.find).toHaveBeenCalledWith("key-4", orgId);
        },
        complete: () => done(),
      });
    });
  });
});
