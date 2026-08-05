import { FormulaValidator, type AstNode } from "./formula-validator.service";
import { mockDeep, type DeepMockProxy } from "jest-mock-extended";
import type { PrismaService } from "../prisma/prisma.service";


describe("FormulaValidator", () => {
  let validator: FormulaValidator;
  let prismaMock: DeepMockProxy<PrismaService>;

  beforeEach(() => {
    prismaMock = mockDeep<PrismaService>();
    prismaMock.metricDependency.findMany.mockResolvedValue([]);
    validator = new FormulaValidator(prismaMock);
  });

  // ---- AST with no refs ----

  it("returns valid=true with empty refs when AST has no refs", async () => {
    const ast: AstNode = {
      type: "literal",
      value: 42,
    };

    const result = await validator.validateAndExtractDependencies(ast);

    expect(result.valid).toBe(true);
    expect(result.refs).toEqual([]);
    expect(result.missingRefs).toEqual([]);
    expect(result.cycles).toEqual([]);
    expect(result.errors).toEqual([]);
  });

  // ---- AST with valid refs ----

  it("returns valid=true with refs extracted when all refs exist in MetricDictionary", async () => {
    const ast: AstNode = {
      type: "ref",
      ref: "uuid-1",
    };

    prismaMock.metricDictionary.findUnique.mockResolvedValue({
      id: "uuid-1",
      code: "RECEITA",
      status: "ACTIVE",
    } as never);

    const result = await validator.validateAndExtractDependencies(ast);

    expect(result.valid).toBe(true);
    expect(result.refs).toEqual(["uuid-1"]);
    expect(result.missingRefs).toEqual([]);
  });

  // ---- AST with missing refs ----

  it("returns valid=false with missingRefs when ref is not in MetricDictionary", async () => {
    const ast: AstNode = {
      type: "ref",
      ref: "uuid-missing",
    };

    prismaMock.metricDictionary.findUnique.mockResolvedValue(null);

    const result = await validator.validateAndExtractDependencies(ast);

    expect(result.valid).toBe(false);
    expect(result.refs).toEqual(["uuid-missing"]);
    expect(result.missingRefs).toEqual(["uuid-missing"]);
    expect(result.errors).toContain(
      "Metrica referenciada nao encontrada: uuid-missing"
    );
  });

  // ---- DEPRECATED metric ----

  it("adds deprecation warning to errors when metric is DEPRECATED but still valid", async () => {
    const ast: AstNode = {
      type: "ref",
      ref: "uuid-deprecated",
    };

    prismaMock.metricDictionary.findUnique.mockResolvedValue({
      id: "uuid-deprecated",
      code: "OLD_METRIC",
      status: "DEPRECATED",
    } as never);

    const result = await validator.validateAndExtractDependencies(ast);

    expect(result.valid).toBe(true);
    expect(result.missingRefs).toEqual([]);
    expect(result.errors).toContain(
      "Atencao: Metrica OLD_METRIC (uuid-deprecated) esta DEPRECATED"
    );
  });

  // ---- AST with refs in left/right/children ----

  it("extracts refs from left, right, and children nodes", async () => {
    const ast: AstNode = {
      type: "operator",
      ref: "root-ref",
      left: {
        type: "ref",
        ref: "left-ref",
      },
      right: {
        type: "ref",
        ref: "right-ref",
      },
      children: [
        {
          type: "ref",
          ref: "child-1-ref",
        },
        {
          type: "ref",
          ref: "child-2-ref",
        },
      ],
    };

    prismaMock.metricDictionary.findUnique.mockResolvedValue({
      id: "any",
      code: "X",
      status: "ACTIVE",
    } as never);

    const result = await validator.validateAndExtractDependencies(ast);

    expect(result.valid).toBe(true);
    expect(result.refs).toEqual(
      expect.arrayContaining([
        "root-ref",
        "left-ref",
        "right-ref",
        "child-1-ref",
        "child-2-ref",
      ])
    );
    expect(result.refs).toHaveLength(5);
  });

  // ---- null/undefined AST node ----

  it("returns empty refs for null AST node", async () => {
    const result = await validator.validateAndExtractDependencies(null as unknown as AstNode);

    expect(result.valid).toBe(true);
    expect(result.refs).toEqual([]);
    expect(result.missingRefs).toEqual([]);
    expect(result.cycles).toEqual([]);
  });

  it("returns empty refs for undefined AST node", async () => {
    const result = await validator.validateAndExtractDependencies(
      undefined as unknown as AstNode
    );

    expect(result.valid).toBe(true);
    expect(result.refs).toEqual([]);
  });

  // ---- Cycle detection: no cycle ----

  it("returns empty cycles array when there are no cyclic dependencies", async () => {
    const ast: AstNode = {
      type: "ref",
      ref: "metric-A",
    };

    prismaMock.metricDictionary.findUnique.mockResolvedValue({
      id: "metric-A",
      code: "A",
      status: "ACTIVE",
    } as never);

    prismaMock.metricDependency.findMany.mockResolvedValue([]);

    const result = await validator.validateAndExtractDependencies(ast);

    expect(result.valid).toBe(true);
    expect(result.cycles).toEqual([]);
  });

  // ---- Cycle detection: simple A->B->A cycle ----

  it("detects simple A->B->A cycle", async () => {
    const ast: AstNode = {
      type: "operator",
      ref: "metric-A",
      left: {
        type: "ref",
        ref: "metric-B",
      },
    };

    prismaMock.metricDictionary.findUnique.mockResolvedValue({
      id: "any",
      code: "X",
      status: "ACTIVE",
    } as never);

    // A depends on B, B depends on A -> cycle
    (prismaMock.metricDependency.findMany as any).mockImplementation(async (args: any) => {
      const sourceId = (args as { where: { sourceId: string } }).where.sourceId;
      if (sourceId === "metric-A") {
        return [{ targetId: "metric-B" }] as never;
      }
      if (sourceId === "metric-B") {
        return [{ targetId: "metric-A" }] as never;
      }
      return [];
    });

    const result = await validator.validateAndExtractDependencies(ast, "metric-A");

    expect(result.valid).toBe(false);
    expect(result.cycles.length).toBeGreaterThan(0);
    expect(result.errors.some((e) => e.startsWith("Ciclos detectados:"))).toBe(
      true
    );
  });

  // ---- Cycle detection: ignores nodes outside AST refs set ----

  it("ignores nodes outside the AST refs set during cycle detection", async () => {
    const ast: AstNode = {
      type: "ref",
      ref: "metric-A",
    };

    prismaMock.metricDictionary.findUnique.mockResolvedValue({
      id: "metric-A",
      code: "A",
      status: "ACTIVE",
    } as never);

    // A depends on external-B, but external-B is not in the AST refs set
    (prismaMock.metricDependency.findMany as any).mockImplementation(async (args: any) => {
      const sourceId = (args as { where: { sourceId: string } }).where.sourceId;
      if (sourceId === "metric-A") {
        return [{ targetId: "external-B" }] as never;
      }
      return [];
    });

    const result = await validator.validateAndExtractDependencies(ast);

    expect(result.valid).toBe(true);
    expect(result.cycles).toEqual([]);
  });

  // ---- Multiple cycles detected ----

  it("detects multiple cycles", async () => {
    const ast: AstNode = {
      type: "operator",
      ref: "metric-A",
      children: [
        { type: "ref", ref: "metric-B" },
        { type: "ref", ref: "metric-C" },
      ],
    };

    prismaMock.metricDictionary.findUnique.mockResolvedValue({
      id: "any",
      code: "X",
      status: "ACTIVE",
    } as never);

    // A->B, B->A (cycle 1) and A->C, C->A (cycle 2)
    (prismaMock.metricDependency.findMany as any).mockImplementation(async (args: any) => {
      const sourceId = (args as { where: { sourceId: string } }).where.sourceId;
      if (sourceId === "metric-A") {
        return [{ targetId: "metric-B" }, { targetId: "metric-C" }] as never;
      }
      if (sourceId === "metric-B") {
        return [{ targetId: "metric-A" }] as never;
      }
      if (sourceId === "metric-C") {
        return [{ targetId: "metric-A" }] as never;
      }
      return [];
    });

    const result = await validator.validateAndExtractDependencies(ast, "metric-A");

    expect(result.valid).toBe(false);
    expect(result.cycles.length).toBe(2);
  });

  // ---- Deduplication ----

  it("deduplicates refs when the same ref appears multiple times in the AST", async () => {
    const ast: AstNode = {
      type: "operator",
      ref: "uuid-1",
      left: {
        type: "ref",
        ref: "uuid-1",
      },
    };

    prismaMock.metricDictionary.findUnique.mockResolvedValue({
      id: "uuid-1",
      code: "DUPLICATE",
      status: "ACTIVE",
    } as never);

    const result = await validator.validateAndExtractDependencies(ast);

    expect(result.refs).toEqual(["uuid-1"]);
    expect(result.refs).toHaveLength(1);
  });

  // ---- Combined: missing refs + deprecated + cycles ----

  it("reports all errors when AST has missing refs, deprecated metrics, and cycles", async () => {
    const ast: AstNode = {
      type: "operator",
      ref: "metric-A",
      left: {
        type: "ref",
        ref: "metric-missing",
      },
      right: {
        type: "ref",
        ref: "metric-deprecated",
      },
    };

    (prismaMock.metricDictionary.findUnique as any).mockImplementation(async (args: any) => {
      const id = (args as { where: { id: string } }).where.id;
      if (id === "metric-A") return { id: "metric-A", code: "A", status: "ACTIVE" } as never;
      if (id === "metric-missing") return null;
      if (id === "metric-deprecated")
        return { id: "metric-deprecated", code: "OLD", status: "DEPRECATED" } as never;
      return null;
    });

    // A depends on A itself -> self-cycle
    (prismaMock.metricDependency.findMany as any).mockImplementation(async (args: any) => {
      const sourceId = (args as { where: { sourceId: string } }).where.sourceId;
      if (sourceId === "metric-A") {
        return [{ targetId: "metric-A" }] as never;
      }
      return [];
    });

    const result = await validator.validateAndExtractDependencies(ast, "metric-A");

    expect(result.valid).toBe(false);
    expect(result.missingRefs).toEqual(["metric-missing"]);
    expect(result.errors).toContain(
      "Metrica referenciada nao encontrada: metric-missing"
    );
    expect(result.errors).toContain(
      "Atencao: Metrica OLD (metric-deprecated) esta DEPRECATED"
    );
    expect(result.errors.some((e) => e.startsWith("Ciclos detectados:"))).toBe(
      true
    );
  });
});
