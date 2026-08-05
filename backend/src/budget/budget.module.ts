import { Module } from "@nestjs/common";
import { BudgetService } from "./budget.service";
import { BudgetCalculationService } from "./budget-calculation.service";
import { BudgetController } from "./budget.controller";
import { ReconciliationModule } from "../reconciliation/reconciliation.module";
import { IdempotencyModule } from "../common/idempotency/idempotency.module";

@Module({
  imports: [ReconciliationModule, IdempotencyModule],
  providers: [BudgetService, BudgetCalculationService],
  controllers: [BudgetController],
  exports: [BudgetService, BudgetCalculationService],
})
export class BudgetModule {}
