import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

/**
 * Tipos de nos da AST (Arvore Sintatica Abstrata).
 */
export interface AstNode {
  type: string;
  ref?: string;
  value?: number;
  left?: AstNode;
  right?: AstNode;
  children?: AstNode[];
}

export interface ValidationResult {
  valid: boolean;
  refs: string[];
  cycles: string[][];
  missingRefs: string[];
  errors: string[];
}

@Injectable()
export class FormulaValidator {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * RN13: Percorre a AST, extrai todos os ref (UUIDs),
   * verifica existencia na MetricDictionary e detecta ciclos via DFS.
   */
  async validateAndExtractDependencies(
    ast: AstNode,
    metricId?: string
  ): Promise<ValidationResult> {
    const refs = this.extractRefs(ast);
    const result: ValidationResult = {
      valid: true,
      refs: [...new Set(refs)],
      cycles: [],
      missingRefs: [],
      errors: [],
    };

    // Verifica existencia das metricas referenciadas
    for (const ref of result.refs) {
      const metric = await this.prisma.metricDictionary.findUnique({
        where: { id: ref },
      });
      if (!metric) {
        result.missingRefs.push(ref);
        result.errors.push(`Metrica referenciada nao encontrada: ${ref}`);
        result.valid = false;
      }
      if (metric && metric.status === "DEPRECATED") {
        result.errors.push(
          `Atencao: Metrica ${metric.code} (${ref}) esta DEPRECATED`
        );
      }
    }

    // Detecta ciclos via DFS
    const cycles = await this.detectCycles(refs, metricId);
    if (cycles.length > 0) {
      result.cycles = cycles;
      result.errors.push(
        `Ciclos detectados: ${cycles.map((c) => c.join(" -> ")).join("; ")}`
      );
      result.valid = false;
    }

    return result;
  }

  /**
   * Extrai todos os UUIDs referenciados na AST.
   */
  private extractRefs(node: AstNode | null | undefined): string[] {
    if (!node) return [];

    const refs: string[] = [];
    if (node.ref) {
      refs.push(node.ref);
    }

    if (node.left) {
      refs.push(...this.extractRefs(node.left));
    }
    if (node.right) {
      refs.push(...this.extractRefs(node.right));
    }
    if (node.children) {
      for (const child of node.children) {
        refs.push(...this.extractRefs(child));
      }
    }

    return refs;
  }

  /**
   * Detecta ciclos em dependencias usando DFS com coloracao.
   * WHITE = nao visitado, GRAY = em processamento, BLACK = processado.
   */
  private async detectCycles(
    refs: string[],
    startMetricId?: string
  ): Promise<string[][]> {
    const color = new Map<string, "WHITE" | "GRAY" | "BLACK">();
    const parent = new Map<string, string | null>();
    const cycles: string[][] = [];

    // Inicializa todos os nos
    const allNodes = new Set(refs);
    if (startMetricId) {
      allNodes.add(startMetricId);
    }

    for (const node of allNodes) {
      color.set(node, "WHITE");
      parent.set(node, null);
    }

    const dfs = async (node: string): Promise<void> => {
      color.set(node, "GRAY");

      // Busca dependencias diretas da metrica
      const dependencies = await this.prisma.metricDependency.findMany({
        where: { sourceId: node },
        select: { targetId: true },
      });

      for (const dep of dependencies) {
        const neighbor = dep.targetId;
        if (!allNodes.has(neighbor)) continue;

        const neighborColor = color.get(neighbor);
        if (neighborColor === "GRAY") {
          // Encontrou um ciclo - reconstroi o caminho
          const cycle: string[] = [neighbor, node];
          let current = node;
          while (current !== neighbor && parent.get(current)) {
            current = parent.get(current)!;
            cycle.push(current);
          }
          cycle.reverse();
          cycles.push(cycle);
        } else if (neighborColor === "WHITE") {
          parent.set(neighbor, node);
          await dfs(neighbor);
        }
      }

      color.set(node, "BLACK");
    };

    // Se temos um metricId inicial, comeca por ele
    if (startMetricId) {
      await dfs(startMetricId);
    }

    // Processa todos os refs que ainda estao WHITE
    for (const ref of refs) {
      if (color.get(ref) === "WHITE") {
        await dfs(ref);
      }
    }

    return cycles;
  }
}
