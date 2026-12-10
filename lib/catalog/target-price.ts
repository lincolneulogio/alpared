export const TARGET_NET_PER_ANIMAL_CENTS = 5_000;
export const TARGET_MONTHLY_ANIMALS = 150;

export interface TargetPriceInputs {
  supplierCostCents: number;
  logisticsPerAnimalCents: number;
  fixedCostsCents: number;
  incomeTaxRate: number;
}

/** Returns a conservative sale price that leaves the target after overhead and estimated tax. */
export function targetSalePriceCents(input: TargetPriceInputs): number | null {
  if (input.incomeTaxRate < 0 || input.incomeTaxRate >= 100) return null;
  if (
    !Number.isSafeInteger(input.supplierCostCents) || input.supplierCostCents < 0 ||
    !Number.isSafeInteger(input.logisticsPerAnimalCents) || input.logisticsPerAnimalCents < 0 ||
    !Number.isSafeInteger(input.fixedCostsCents) || input.fixedCostsCents < 0
  ) return null;

  const fixedCostPerAnimalCents = Math.ceil(input.fixedCostsCents / TARGET_MONTHLY_ANIMALS);
  const netTargetBeforeTaxCents = Math.ceil(TARGET_NET_PER_ANIMAL_CENTS * 100 / (100 - input.incomeTaxRate));
  return input.supplierCostCents + input.logisticsPerAnimalCents + fixedCostPerAnimalCents + netTargetBeforeTaxCents;
}
