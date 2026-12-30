import type { UsageProviderKind } from "@t3tools/contracts/usage";
import type { UsagePeriod } from "@t3tools/shared/usageMerge";
import { describe, expect, it } from "vite-plus/test";

import { buildChartDays } from "./usageChartData.ts";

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

describe("buildChartDays", () => {
  const daily = [
    day("2026-11-01", {
      claude: { costUsd: 3, totalTokens: 100 },
      codex: { costUsd: 1, totalTokens: 300 },
    }),
    day("2026-11-02", {}),
    day("2026-11-03", { claude: { costUsd: 2, totalTokens: 0 } }),
  ];

  it("preserves raw totals and provider breakdowns for scrubbing", () => {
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
