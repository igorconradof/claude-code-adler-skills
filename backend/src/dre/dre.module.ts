import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { FormulaValidator } from "./formula-validator.service";
import { AstEvaluatorService } from "./ast-evaluator.service";
import { DreCalculationService } from "./dre-calculation.service";
import { DreController } from "./dre.controller";
import { BudgetModule } from "../budget/budget.module";
import { ReconciliationModule } from "../reconciliation/reconciliation.module";

@Module({
  imports: [AuthModule, BudgetModule, ReconciliationModule],
  providers: [FormulaValidator, AstEvaluatorService, DreCalculationService],
  controllers: [DreController],
  exports: [FormulaValidator, AstEvaluatorService, DreCalculationService],
})
export class DreModule {}
