import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from "@nestjs/common";
import { Observable, of } from "rxjs";
import { tap } from "rxjs/operators";
import { Response } from "express";
import { IdempotencyService } from "./idempotency.service";
import { JwtUser } from "../../auth/roles.guard";

/**
 * Interceptor that provides request idempotency via the `X-Idempotency-Key` header.
 *
 * - If the header is absent, the request passes through unchanged.
 * - If the header is present:
 *   1. Checks the database for a previously stored response for that key+org pair.
 *   2. If found (and not expired), returns the cached response without calling
 *      the handler — the handler never executes.
 *   3. If not found, the handler executes normally; after it completes, the
 *      response is stored for future retries.
 *
 * The key is scoped to the authenticated user's organization, so two
 * organizations can use the same key without collision.
 */
@Injectable()
export class IdempotencyInterceptor implements NestInterceptor {
  private readonly logger = new Logger(IdempotencyInterceptor.name);

  private static readonly HEADER = "x-idempotency-key";

  constructor(private readonly idempotencyService: IdempotencyService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest();
    const response = context.switchToHttp().getResponse<Response>();

    const key = request.headers?.[IdempotencyInterceptor.HEADER] as
      | string
      | undefined;

    // No key → pass through without idempotency
    if (!key) {
      return next.handle();
    }

    const user = request.user as JwtUser | undefined;

    // No authenticated user → pass through (shouldn't happen behind AuthGuard,
    // but be safe)
    if (!user?.organizationId) {
      this.logger.warn(
        "Idempotency key received without authenticated user — skipping",
      );
      return next.handle();
    }

    return new Observable<unknown>((subscriber) => {
      this.idempotencyService
        .find(key, user.organizationId)
        .then((cached) => {
          if (cached) {
            // Return the cached response — do NOT call the handler
            this.logger.debug(
              `Returning cached response for idempotency key: ${key}`,
            );
            response.status(cached.statusCode);
            subscriber.next(cached.body);
            subscriber.complete();
            return;
          }

          // No cached response: execute the handler and store the result
          next
            .handle()
            .pipe(
              tap({
                next: (body: unknown) => {
                  // Store the response for future retries (fire-and-forget)
                  this.idempotencyService
                    .store(
                      key,
                      user.organizationId,
                      response.statusCode,
                      body,
                    )
                    .catch((err: unknown) => {
                      this.logger.error(
                        `Failed to store idempotency record for key ${key}`,
                        err,
                      );
                    });
                },
                error: (err: unknown) => {
                  // Errors are NOT stored — the client can safely retry
                  subscriber.error(err);
                },
              }),
            )
            .subscribe({
              next: (value: unknown) => subscriber.next(value),
              error: (err: unknown) => subscriber.error(err),
              complete: () => subscriber.complete(),
            });
        })
        .catch((err: unknown) => {
          this.logger.error(
            `Idempotency lookup failed for key ${key}, falling through`,
            err,
          );
          // On lookup failure, pass through — better to process the request
          // than to block it
          next
            .handle()
            .subscribe({
              next: (value: unknown) => subscriber.next(value),
              error: (err2: unknown) => subscriber.error(err2),
              complete: () => subscriber.complete(),
            });
        });
    });
  }
}
