import type { UsageProviderKind } from "@t3tools/contracts/usage";
import type { UsagePeriod } from "@t3tools/shared/usageMerge";

import { PROVIDER_ORDER } from "./usageProviders";

export type UsageChartMetric = "cost" | "tokens";

export interface UsageChartDay {
  readonly day: string;
  readonly values: readonly { readonly provider: UsageProviderKind; readonly value: number }[];
  readonly total: number;
}

export function buildChartDays(
  periods: readonly UsagePeriod[],
  metric: UsageChartMetric,
): readonly UsageChartDay[] {
  return periods.map(({ start, byProvider }) => {
    const values = PROVIDER_ORDER.map((provider) => {
      const entry = byProvider.get(provider);
      const value = entry === undefined ? 0 : metric === "cost" ? entry.costUsd : entry.totalTokens;
      return { provider, value };
    });
    return {
      day: start,
      values,
      total: values.reduce((sum, entry) => sum + entry.value, 0),
    };
  });
}
