import {
  Catch,
  ExceptionFilter,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from "@nestjs/common";
import type { Request, Response } from "express";

const isProduction = (): boolean => process.env["NODE_ENV"] === "production";

/**
 * Global exception filter that sanitizes error responses.
 *
 * In production: hides stack traces, Prisma internal details, and
 * unexpected error messages. Returns a generic message for 500 errors.
 *
 * In development: includes the original error message for debugging.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const _request = ctx.getRequest<Request>();

    let status: number;
    let message: string;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === "string") {
        message = exceptionResponse;
      } else if (
        typeof exceptionResponse === "object" &&
        exceptionResponse !== null
      ) {
        // Respect custom message set by service/controller
        const resp = exceptionResponse as Record<string, unknown>;
        const rawMessage = resp["message"];
        if (typeof rawMessage === "string") {
          message = rawMessage;
        } else if (Array.isArray(rawMessage)) {
          // ValidationPipe returns message as string[]
          message = (rawMessage as string[]).join("; ");
        } else {
          message = exception.message;
        }
      } else {
        message = exception.message;
      }
    } else {
      // Unhandled exception (non-HttpException)
      status = HttpStatus.INTERNAL_SERVER_ERROR;
      const err =
        exception instanceof Error ? exception : new Error(String(exception));
      this.logger.error(
        `Unhandled exception: ${err.message}`,
        isProduction() ? undefined : err.stack,
      );

      message = isProduction()
        ? "Internal server error"
        : `Internal server error: ${err.message}`;
    }

    // In production, sanitize Prisma error messages that may leak schema details
    if (isProduction() && status === HttpStatus.INTERNAL_SERVER_ERROR) {
      message = "Internal server error";
    }

    // Log 5xx errors for monitoring
    if (status >= 500) {
      const errorMessage =
        exception instanceof Error ? exception.message : String(exception);
      this.logger.error(
        `HTTP ${status}: ${errorMessage}`,
        isProduction() ? undefined : (exception as Error).stack,
      );
    }

    response.status(status).json({
      statusCode: status,
      message,
      ...(isProduction() ? {} : { timestamp: new Date().toISOString() }),
    });
  }
}
