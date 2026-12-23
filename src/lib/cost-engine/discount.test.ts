
import { describe, expect, it } from "vitest";
import { calculateCommittedCapacityDiscount } from "./discount";

describe("calculateCommittedCapacityDiscount", () => {
  it("applies a 20% discount to eligible spend", () => {
    const result = calculateCommittedCapacityDiscount(1000);

    expect(result.monthlyDiscount).toBe(200);
    expect(result.optimizedSpendAfterDiscount).toBe(800);
  });

  it("calculates discount for partially eligible spend", () => {
    const result = calculateCommittedCapacityDiscount(1000, 0.5);

    expect(result.eligibleSpend).toBe(500);
    expect(result.monthlyDiscount).toBe(100);
    expect(result.optimizedSpendAfterDiscount).toBe(900);
  });

  it("returns unchanged spend when no spend is eligible", () => {
    const result = calculateCommittedCapacityDiscount(1000, 0);

    expect(result.monthlyDiscount).toBe(0);
    expect(result.optimizedSpendAfterDiscount).toBe(1000);
  });

  it("returns zero for zero optimized spend", () => {
    const result = calculateCommittedCapacityDiscount(0);

    expect(result.monthlyDiscount).toBe(0);
    expect(result.optimizedSpendAfterDiscount).toBe(0);
  });

  it("rejects negative optimized spend", () => {
    expect(() =>
      calculateCommittedCapacityDiscount(-100),
    ).toThrow("non-negative number");
  });

  it("rejects eligible spend share above 1", () => {
    expect(() =>
      calculateCommittedCapacityDiscount(1000, 1.5),
    ).toThrow("Eligible spend share");
  });

  it("rejects negative eligible spend share", () => {
    expect(() =>
      calculateCommittedCapacityDiscount(1000, -0.2),
    ).toThrow("Eligible spend share");
  });
});
