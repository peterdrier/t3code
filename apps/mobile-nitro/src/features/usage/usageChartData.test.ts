import type { UsageProviderKind } from "@t3tools/contracts/usage";
import type { UsagePeriod } from "@t3tools/shared/usageMerge";
import { describe, expect, it } from "vite-plus/test";

import { buildChartBars, buildChartDays } from "./usageChartData.ts";

function day(
  date: string,
  byProvider: Partial<Record<UsageProviderKind, { costUsd: number; totalTokens: number }>>,
): UsagePeriod {
  const entries = Object.entries(byProvider) as [
    UsageProviderKind,
    { costUsd: number; totalTokens: number },
  ][];
  return {
    start: date,
    costUsd: entries.reduce((sum, [, entry]) => sum + entry.costUsd, 0),
    totalTokens: entries.reduce((sum, [, entry]) => sum + entry.totalTokens, 0),
    byProvider: new Map(entries),
  } as UsagePeriod;
}

describe("buildChartBars", () => {
  const daily = [
    day("2026-11-01", {
      claude: { costUsd: 3, totalTokens: 100 },
      codex: { costUsd: 1, totalTokens: 300 },
    }),
    day("2026-11-02", {}),
    day("2026-11-03", { claude: { costUsd: 2, totalTokens: 0 } }),
  ];

  it("scales the busiest period to the full height and stacks providers in chart order", () => {
    const bars = buildChartBars(daily, "cost", 100);
    expect(bars.map((bar) => bar.height)).toEqual([100, 0, 50]);
    expect(bars[0]!.segments).toEqual([
      { provider: "codex", height: 25 },
      { provider: "claude", height: 75 },
    ]);
    expect(bars[1]!.segments).toEqual([]);
  });

  it("charts tokens independently of cost and leaves empty providers out", () => {
    const bars = buildChartBars(daily, "tokens", 80);
    expect(bars.map((bar) => bar.height)).toEqual([80, 0, 0]);
    expect(bars[2]!.segments).toEqual([]);
  });

  it("preserves raw totals and provider breakdowns in buildChartDays for scrubbing", () => {
    const buckets = buildChartDays(daily, "cost");
    expect(buckets).toEqual([
      {
        day: "2026-11-01",
        total: 4,
        values: [
          { provider: "codex", value: 1 },
          { provider: "claude", value: 3 },
        ],
      },
      { day: "2026-11-02", total: 0, values: [] },
      {
        day: "2026-11-03",
        total: 2,
        values: [{ provider: "claude", value: 2 }],
      },
    ]);
  });
});
