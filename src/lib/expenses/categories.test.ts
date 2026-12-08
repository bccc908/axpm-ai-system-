import { describe, expect, it } from "vitest";
import { CLEAN_CATEGORIES, normalizeNewCategory } from "@/lib/expenses/categories";

describe("clean expense categories", () => {
  it("has a short unique list including Other and distinct existing values such as train", () => {
    expect(new Set(CLEAN_CATEGORIES).size).toBe(CLEAN_CATEGORIES.length);
    expect(CLEAN_CATEGORIES).toContain("Other");
    expect(CLEAN_CATEGORIES).toContain("train");
    expect(CLEAN_CATEGORIES).toContain("hotel");
    expect(CLEAN_CATEGORIES).toContain("eSIM / SIM");
  });

  it("merges obvious typos and duplicates, and keeps hotel as one category", () => {
    expect(normalizeNewCategory("drinkl")).toBe("drink");
    expect(normalizeNewCategory("ESIM")).toBe("eSIM / SIM");
    expect(normalizeNewCategory("e-sim")).toBe("eSIM / SIM");
    expect(normalizeNewCategory("sim")).toBe("eSIM / SIM");
    expect(normalizeNewCategory("flight ticket")).toBe("flight");
    expect(normalizeNewCategory("fllight")).toBe("flight");
    expect(normalizeNewCategory("grab-titi")).toBe("grab");
    expect(normalizeNewCategory("hoetl")).toBe("hotel");
    expect(normalizeNewCategory("hotel 2 days")).toBe("hotel");
    expect(normalizeNewCategory("hotel dalian")).toBe("hotel");
    expect(normalizeNewCategory("hotel shanghai")).toBe("hotel");
    expect(normalizeNewCategory("hotel yang zhou")).toBe("hotel");
  });

  it("does not guess unclear values", () => {
    expect(normalizeNewCategory("taxi")).toBe("taxi");
    expect(normalizeNewCategory("滴滴")).toBe("滴滴");
    expect(normalizeNewCategory("微信钱包")).toBe("微信钱包");
    expect(normalizeNewCategory("wechatpay")).toBe("wechatpay");
    expect(normalizeNewCategory("")).toBeNull();
  });
});
