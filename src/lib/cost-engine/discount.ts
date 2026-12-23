
export const METERLINE_DISCOUNT_RATE = 0.2;

export interface DiscountBreakdown {
  optimizedSpendBeforeDiscount: number;
  eligibleSpend: number;
  discountRate: number;
  monthlyDiscount: number;
  optimizedSpendAfterDiscount: number;
}

export function calculateCommittedCapacityDiscount(
  optimizedSpend: number,
  eligibleSpendShare: number = 1,
): DiscountBreakdown {
  if (!Number.isFinite(optimizedSpend) || optimizedSpend < 0) {
    throw new Error("Optimized spend must be a non-negative number");
  }

  if (
    !Number.isFinite(eligibleSpendShare) ||
    eligibleSpendShare < 0 ||
    eligibleSpendShare > 1
  ) {
    throw new Error("Eligible spend share must be between 0 and 1");
  }

  const eligibleSpend = optimizedSpend * eligibleSpendShare;

  const monthlyDiscount =
    eligibleSpend * METERLINE_DISCOUNT_RATE;

  return {
    optimizedSpendBeforeDiscount: optimizedSpend,
    eligibleSpend,
    discountRate: METERLINE_DISCOUNT_RATE,
    monthlyDiscount,
    optimizedSpendAfterDiscount: optimizedSpend - monthlyDiscount,
  };
}
