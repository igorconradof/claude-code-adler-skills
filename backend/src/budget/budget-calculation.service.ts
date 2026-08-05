import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import type { BudgetLine, BudgetDeltaRule } from "@prisma/client";
import { Prisma } from "@prisma/client";

export interface AdjustedBudgetLine {
  accountCode: string;
  accountName: string;
  costCenterId: string;
  period: string;
  type: string;
  originalAmount: Prisma.Decimal;
  adjustedAmount: Prisma.Decimal;
  appliedRules: string[];
}

@Injectable()
export class BudgetCalculationService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Carrega a versao base e aplica as regras delta do cenario.
   * Se a versao tem pai, carrega as linhas do pai como base.
   * Aplica regras PERCENTAGE ou ABSOLUTE sobre as linhas que batem com targetAccountCode.
   */
  async getBudgetWithScenario(
    versionId: string,
    scenarioId: string,
    organizationId: string,
  ): Promise<AdjustedBudgetLine[]> {
    const version = await this.prisma.budgetVersion.findFirst({
      where: {
        id: versionId,
        BudgetCycle: { Company: { organizationId } },
      },
      include: {
        BudgetScenario: {
          where: { id: scenarioId },
          include: { BudgetDeltaRule: true },
        },
      },
    });
    if (!version) {
      throw new NotFoundException("Versao nao encontrada");
    }

    const scenario = version.BudgetScenario[0];
    if (!scenario) {
      throw new NotFoundException("Cenario nao encontrado nesta versao");
    }

    // Carrega linhas da versao pai ou da propria versao
    let baseLines: BudgetLine[];
    if (version.parentVersionId) {
      baseLines = await this.prisma.budgetLine.findMany({
        where: { versionId: version.parentVersionId },
      });
    } else {
      baseLines = await this.prisma.budgetLine.findMany({
        where: { versionId: version.id },
      });
    }

    // Constroi um mapa de regras por accountCode para lookup rapido
    const rulesByAccount = new Map<string, BudgetDeltaRule[]>();
    for (const rule of scenario.BudgetDeltaRule) {
      const existing = rulesByAccount.get(rule.targetAccountCode) ?? [];
      existing.push(rule);
      rulesByAccount.set(rule.targetAccountCode, existing);
    }

    return baseLines.map((line) => {
      const rules = rulesByAccount.get(line.accountCode) ?? [];
      let adjustedAmount = line.amount;
      const appliedRules: string[] = [];

      for (const rule of rules) {
        if (rule.type === "PERCENTAGE") {
          const delta = line.amount.mul(rule.value).div(100);
          adjustedAmount = adjustedAmount.add(delta);
          appliedRules.push(
            `${rule.type} ${rule.value.toString()}% (${rule.description ?? ""})`
          );
        } else if (rule.type === "ABSOLUTE") {
          adjustedAmount = adjustedAmount.add(rule.value);
          appliedRules.push(
            `${rule.type} ${rule.value.toString()} (${rule.description ?? ""})`
          );
        }
      }

      return {
        accountCode: line.accountCode,
        accountName: line.accountName,
        costCenterId: line.costCenterId,
        period: line.period,
        type: line.type,
        originalAmount: line.amount,
        adjustedAmount,
        appliedRules,
      };
    });
  }
}
