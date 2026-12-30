import type { UsageProviderKind } from "@t3tools/contracts/usage";
import type { UsagePeriod } from "@t3tools/shared/usageMerge";

import { PROVIDER_ORDER } from "./usageProviders.ts";

export type UsageChartMetric = "cost" | "tokens";

export interface UsageChartDay {
  readonly day: string;
  readonly total: number;
  /** Bottom-first, empty providers left out. */
  readonly values: readonly { readonly provider: UsageProviderKind; readonly value: number }[];
}

export interface UsageChartBar {
  readonly day: string;
  readonly height: number;
  /** Bottom-first, empty providers left out. */
  readonly segments: readonly { readonly provider: UsageProviderKind; readonly height: number }[];
}

/** Raw stacked totals per period, preserving PROVIDER_ORDER for interactive scrubbing. */
export function buildChartDays(
  periods: readonly UsagePeriod[],
  metric: UsageChartMetric,
): readonly UsageChartDay[] {
  return periods.map(({ start, byProvider }) => {
    const values = PROVIDER_ORDER.flatMap((provider) => {
      const entry = byProvider.get(provider);
      const value = entry === undefined ? 0 : metric === "cost" ? entry.costUsd : entry.totalTokens;
      return value > 0 ? [{ provider, value }] : [];
    });
    return { day: start, values, total: values.reduce((sum, entry) => sum + entry.value, 0) };
  });
}

/** One stacked bar per period, scaled so the tallest period fills `height`. */
export function buildChartBars(
  periods: readonly UsagePeriod[],
  metric: UsageChartMetric,
  height: number,
): readonly UsageChartBar[] {
  const days = buildChartDays(periods, metric);
  const peak = days.reduce((max, period) => Math.max(max, period.total), 0);
  const scale = peak === 0 ? 0 : height / peak;
  return days.map((period) => ({
    day: period.day,
    height: period.total * scale,
    segments: period.values.map((entry) => ({
      provider: entry.provider,
      height: entry.value * scale,
    })),
  }));
}
