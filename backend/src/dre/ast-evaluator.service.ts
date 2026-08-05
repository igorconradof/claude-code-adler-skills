import { Injectable } from "@nestjs/common";
import type { AstNode } from "./formula-validator.service";

/**
 * Contexto de avaliacao: fornece valores para metricas referenciadas.
 */
export interface EvaluationContext {
  getMetricValue(refId: string): Promise<number>;
  getVariable?(name: string): number;
}

@Injectable()
export class AstEvaluatorService {
  /**
   * Avalia recursivamente um no da AST.
   * Suporta operadores: add, subtract, multiply, divide, percentage_of.
   * Implementa protecao contra divisao por zero.
   */
  async evaluate(
    node: AstNode | null | undefined,
    context: EvaluationContext
  ): Promise<number> {
    if (!node) return 0;

    switch (node.type) {
      case "number":
        return node.value ?? 0;

      case "ref":
        if (!node.ref) return 0;
        return context.getMetricValue(node.ref);

      case "add":
        return (
          (await this.evaluate(node.left, context)) +
          (await this.evaluate(node.right, context))
        );

      case "subtract":
        return (
          (await this.evaluate(node.left, context)) -
          (await this.evaluate(node.right, context))
        );

      case "multiply":
        return (
          (await this.evaluate(node.left, context)) *
          (await this.evaluate(node.right, context))
        );

      case "divide": {
        const numerator = await this.evaluate(node.left, context);
        const denominator = await this.evaluate(node.right, context);
        if (denominator === 0) {
          return 0; // Protecao contra divisao por zero
        }
        return numerator / denominator;
      }

      case "percentage_of": {
        const base = await this.evaluate(node.left, context);
        const pct = await this.evaluate(node.right, context);
        return (base * pct) / 100;
      }

      case "negate":
        return -(await this.evaluate(node.left, context));

      case "sum": {
        if (!node.children) return 0;
        let total = 0;
        for (const child of node.children) {
          total += await this.evaluate(child, context);
        }
        return total;
      }

      default:
        return 0;
    }
  }
}
