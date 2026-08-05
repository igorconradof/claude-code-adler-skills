import { AstEvaluatorService, type EvaluationContext } from "./ast-evaluator.service";
import type { AstNode } from "./formula-validator.service";

function makeContext(values: Record<string, number>): EvaluationContext {
  return {
    getMetricValue: async (refId: string) => {
      if (refId in values) return values[refId];
      return 0;
    },
  };
}

function node(
  type: string,
  overrides: Partial<AstNode> = {}
): AstNode {
  return { type, ...overrides } as AstNode;
}

describe("AstEvaluatorService", () => {
  let service: AstEvaluatorService;

  beforeEach(() => {
    service = new AstEvaluatorService();
  });

  // ---- number ----

  it("evaluates a number node", async () => {
    const result = await service.evaluate(node("number", { value: 42 }), makeContext({}));
    expect(result).toBe(42);
  });

  it("evaluates a number node with value 0", async () => {
    const result = await service.evaluate(node("number", { value: 0 }), makeContext({}));
    expect(result).toBe(0);
  });

  it("evaluates a number node with null value as 0", async () => {
    const result = await service.evaluate(node("number", { value: undefined }), makeContext({}));
    expect(result).toBe(0);
  });

  // ---- ref ----

  it("evaluates a ref node by calling getMetricValue", async () => {
    const ctx = makeContext({ "metric-1": 150 });
    const result = await service.evaluate(node("ref", { ref: "metric-1" }), ctx);
    expect(result).toBe(150);
  });

  it("evaluates a ref node with missing ref as 0", async () => {
    const result = await service.evaluate(node("ref", { ref: undefined }), makeContext({}));
    expect(result).toBe(0);
  });

  it("evaluates a ref node with unknown metric id as 0", async () => {
    const ctx = makeContext({});
    const result = await service.evaluate(node("ref", { ref: "unknown" }), ctx);
    expect(result).toBe(0);
  });

  // ---- add ----

  it("evaluates an add node", async () => {
    const tree = node("add", {
      left: node("number", { value: 10 }),
      right: node("number", { value: 20 }),
    });
    const result = await service.evaluate(tree, makeContext({}));
    expect(result).toBe(30);
  });

  it("evaluates nested add operations", async () => {
    const tree = node("add", {
      left: node("add", {
        left: node("number", { value: 1 }),
        right: node("number", { value: 2 }),
      }),
      right: node("number", { value: 3 }),
    });
    const result = await service.evaluate(tree, makeContext({}));
    expect(result).toBe(6);
  });

  // ---- subtract ----

  it("evaluates a subtract node", async () => {
    const tree = node("subtract", {
      left: node("number", { value: 100 }),
      right: node("number", { value: 30 }),
    });
    const result = await service.evaluate(tree, makeContext({}));
    expect(result).toBe(70);
  });

  it("evaluates subtraction resulting in negative", async () => {
    const tree = node("subtract", {
      left: node("number", { value: 10 }),
      right: node("number", { value: 50 }),
    });
    const result = await service.evaluate(tree, makeContext({}));
    expect(result).toBe(-40);
  });

  // ---- multiply ----

  it("evaluates a multiply node", async () => {
    const tree = node("multiply", {
      left: node("number", { value: 6 }),
      right: node("number", { value: 7 }),
    });
    const result = await service.evaluate(tree, makeContext({}));
    expect(result).toBe(42);
  });

  it("evaluates multiplication by zero", async () => {
    const tree = node("multiply", {
      left: node("number", { value: 999 }),
      right: node("number", { value: 0 }),
    });
    const result = await service.evaluate(tree, makeContext({}));
    expect(result).toBe(0);
  });

  // ---- divide ----

  it("evaluates a divide node", async () => {
    const tree = node("divide", {
      left: node("number", { value: 100 }),
      right: node("number", { value: 4 }),
    });
    const result = await service.evaluate(tree, makeContext({}));
    expect(result).toBe(25);
  });

  it("evaluates divide by zero returning 0 (guard)", async () => {
    const tree = node("divide", {
      left: node("number", { value: 100 }),
      right: node("number", { value: 0 }),
    });
    const result = await service.evaluate(tree, makeContext({}));
    expect(result).toBe(0);
  });

  it("evaluates divide with zero numerator", async () => {
    const tree = node("divide", {
      left: node("number", { value: 0 }),
      right: node("number", { value: 5 }),
    });
    const result = await service.evaluate(tree, makeContext({}));
    expect(result).toBe(0);
  });

  // ---- percentage_of ----

  it("evaluates a percentage_of node", async () => {
    const tree = node("percentage_of", {
      left: node("number", { value: 200 }),
      right: node("number", { value: 15 }),
    });
    const result = await service.evaluate(tree, makeContext({}));
    expect(result).toBe(30); // 200 * 15 / 100
  });

  it("evaluates percentage_of with 0 percent", async () => {
    const tree = node("percentage_of", {
      left: node("number", { value: 500 }),
      right: node("number", { value: 0 }),
    });
    const result = await service.evaluate(tree, makeContext({}));
    expect(result).toBe(0);
  });

  // ---- negate ----

  it("evaluates a negate node", async () => {
    const tree = node("negate", {
      left: node("number", { value: 42 }),
    });
    const result = await service.evaluate(tree, makeContext({}));
    expect(result).toBe(-42);
  });

  it("evaluates negate of a negative number", async () => {
    const tree = node("negate", {
      left: node("number", { value: -10 }),
    });
    const result = await service.evaluate(tree, makeContext({}));
    expect(result).toBe(10);
  });

  // ---- sum ----

  it("evaluates a sum node with children", async () => {
    const tree = node("sum", {
      children: [
        node("number", { value: 10 }),
        node("number", { value: 20 }),
        node("number", { value: 30 }),
      ],
    });
    const result = await service.evaluate(tree, makeContext({}));
    expect(result).toBe(60);
  });

  it("evaluates a sum node with no children as 0", async () => {
    const tree = node("sum", { children: [] });
    const result = await service.evaluate(tree, makeContext({}));
    expect(result).toBe(0);
  });

  it("evaluates a sum node with null children as 0", async () => {
    const tree = node("sum", { children: undefined });
    const result = await service.evaluate(tree, makeContext({}));
    expect(result).toBe(0);
  });

  it("evaluates sum with mixed ref and number children", async () => {
    const ctx = makeContext({ "ref-a": 100 });
    const tree = node("sum", {
      children: [
        node("number", { value: 50 }),
        node("ref", { ref: "ref-a" }),
      ],
    });
    const result = await service.evaluate(tree, ctx);
    expect(result).toBe(150);
  });

  // ---- edge cases ----

  it("returns 0 for null node", async () => {
    const result = await service.evaluate(null, makeContext({}));
    expect(result).toBe(0);
  });

  it("returns 0 for undefined node", async () => {
    const result = await service.evaluate(undefined, makeContext({}));
    expect(result).toBe(0);
  });

  it("returns 0 for unknown node type", async () => {
    const result = await service.evaluate(node("unknown_type", { value: 999 }), makeContext({}));
    expect(result).toBe(0);
  });

  // ---- complex expression ----

  it("evaluates a complex nested expression", async () => {
    // (10 + 20) * 2 - (100 / 4) = 60 - 25 = 35
    const tree = node("subtract", {
      left: node("multiply", {
        left: node("add", {
          left: node("number", { value: 10 }),
          right: node("number", { value: 20 }),
        }),
        right: node("number", { value: 2 }),
      }),
      right: node("divide", {
        left: node("number", { value: 100 }),
        right: node("number", { value: 4 }),
      }),
    });
    const result = await service.evaluate(tree, makeContext({}));
    expect(result).toBe(35);
  });
});
