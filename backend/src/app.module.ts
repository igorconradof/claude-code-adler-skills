import { Module } from "@nestjs/common";
import { APP_FILTER } from "@nestjs/core";
import { ThrottlerModule, ThrottlerGuard } from "@nestjs/throttler";
import { APP_GUARD } from "@nestjs/core";
import { PrismaModule } from "./prisma/prisma.module";
import { CryptoModule } from "./crypto/crypto.module";
import { AuthModule } from "./auth/auth.module";
import { AdminModule } from "./admin/admin.module";
import { BudgetModule } from "./budget/budget.module";
import { ReconciliationModule } from "./reconciliation/reconciliation.module";
import { DreModule } from "./dre/dre.module";
import { PlanningModule } from "./planning/planning.module";
import { EtlModule } from "./etl/etl.module";
import { IntegrationModule } from "./integration/integration.module";
import { BiModule } from "./bi/bi.module";
import { HealthModule } from "./health/health.module";
import { AllExceptionsFilter } from "./common";

@Module({
  imports: [
    // Global rate limiting: 100 requests per 60 seconds per endpoint by default
    ThrottlerModule.forRoot([
      {
        name: "default",
        ttl: 60_000,
        limit: 100,
      },
    ]),
    CryptoModule,
    PrismaModule,
    AuthModule,
    AdminModule,
    BudgetModule,
    ReconciliationModule,
    DreModule,
    PlanningModule,
    EtlModule,
    IntegrationModule,
    BiModule,
    HealthModule,
  ],
  providers: [
    // Global exception filter to sanitize error responses
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter,
    },
    // Global rate limiting guard (applied to all routes by default)
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
