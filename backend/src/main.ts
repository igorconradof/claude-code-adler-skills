import { NestFactory } from "@nestjs/core";
import { ValidationPipe } from "@nestjs/common";
import type { NestExpressApplication } from "@nestjs/platform-express";
import helmet from "helmet";
import { AppModule } from "./app.module";

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // Trust the first proxy (required behind nginx/ALB for rate limiting by IP)
  app.set("trust proxy", true);

  // ---- Security headers via Helmet ----
  app.use(helmet());

  // ---- CORS ----
  const corsOrigin = process.env["CORS_ORIGIN"] ?? "http://localhost:3000";
  app.enableCors({
    origin: corsOrigin,
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
    allowedHeaders: ["Content-Type", "Authorization"],
  });

  // ---- Global prefix ----
  app.setGlobalPrefix("api/v1");

  // ---- Body parser size limits ----
  app.useBodyParser("json", { limit: "1mb" });

  // ---- Disable X-Powered-By (belt-and-suspenders with Helmet) ----
  app.disable("x-powered-by");

  // ---- Global validation pipe ----
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const port = process.env["PORT"] ?? 3001;
  await app.listen(port);

  const nodeEnv = process.env["NODE_ENV"] ?? "development";
  console.log(
    `Backend running on http://localhost:${String(port)} [${nodeEnv}]`,
  );
}

bootstrap().catch((err: unknown) => {
  const message = err instanceof Error ? err.message : String(err);
  console.error("Bootstrap failed:", message);
  process.exit(1);
});
