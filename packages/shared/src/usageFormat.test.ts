// oxlint-disable effecttsgo/global-date -- A fixed instant keeps calendar-window assertions deterministic.
import { describe, expect, it, vi } from "vite-plus/test";
import type { UsageSource, UsageStep, UsageSummaryInput } from "@t3tools/contracts/usage";

import {
  formatRelativeHourShort,
  formatTokens,
  makeWindow,
  usageChart,
  usageSourceMessages,
} from "./usageFormat.ts";
import { UsagePeriodTotals } from "./usageMerge.ts";

function malformedSource(count: number, overrides: Partial<UsageSource> = {}): UsageSource {
  return {
    fingerprint: {
      hostId: "demo-host",
      provider: "codex",
      resolvedHomePath: "/demo/codex",
      volumeId: "demo-volume",
    },
    status: "partial",
    scannedFiles: 1,
    skippedFiles: 0,
    malformedRecords: count,
    distinctSessions: 1,
    message: `${count} malformed or inconsistent usage record(s) were skipped; usage may be incomplete.`,
    ...overrides,
  };
}

describe("usage source messages", () => {
  it("combines different skipped-record counts into one warning", () => {
    const codex = malformedSource(1);
    const claude = malformedSource(11, {
      fingerprint: { ...codex.fingerprint, provider: "claude", resolvedHomePath: "/demo/claude" },
    });

    expect(usageSourceMessages([codex, claude])).toEqual([
      "12 malformed or inconsistent usage record(s) were skipped; usage may be incomplete.",
    ]);
  });
});

describe("token formatting", () => {
  it("uses the app language's decimal separator and keeps English unchanged", () => {
    expect([1_500, 1_250_000, 12_300, 999_999].map((n) => formatTokens(n))).toEqual([
      "1.50K",
      "1.25M",
      "12.3K",
      "1M",
    ]);
    expect([1_500, 1_250_000, 12_300, 999_999].map((n) => formatTokens(n, "de"))).toEqual([
      "1,50K",
      "1,25M",
      "12,3K",
      "1M",
    ]);
  });

  it("rounds halfway values up in every unit", () => {
    expect(
      [2_665, 2_675, 10_350, 100_500, 10_350_000, 999_500, -10_350].map((n) => formatTokens(n)),
    ).toEqual(["2.67K", "2.68K", "10.4K", "101K", "10.4M", "1M", "-10.4K"]);
  });
});

describe("hourly usage formatting", () => {
  it("uses ISO day keys when Intl formats Canadian dates month first", () => {
    const DateTimeFormat = Intl.DateTimeFormat;
    using _legacyFormat = vi
      .spyOn(Intl, "DateTimeFormat")
      .mockImplementation(function (locale, options) {
        return new DateTimeFormat(locale === "en-CA" ? "en-US" : locale, options);
      });

    const now = new Date(2026, 7, 11, 12, 37);
    expect(makeWindow(2, now)).toMatchObject({
      sinceDay: "2026-08-10",
      untilDay: "2026-08-11",
    });
    expect(makeWindow(1, now, "hour")).toMatchObject({
      sinceDay: "2026-08-10",
      untilDay: "2026-08-11",
    });
    expect(
      formatRelativeHourShort(
        "2026-08-11T00:00:00Z",
        "2026-08-11T08:00:00Z",
        "America/Los_Angeles",
      ),
    ).toBe("5 PM yesterday");
  });

  it("charts each period by its step, or by day when an older server sent days", () => {
    const now = new Date(2026, 7, 11, 12, 37, 42);
    const lastHour = new Date(2026, 7, 11, 11, 37).toISOString();
    const chart = (window: UsageSummaryInput, start: string, step?: UsageStep) => {
      const usage = new UsagePeriodTotals(start);
      usage.add("claude", { costUsd: 1, totalTokens: 1 });
      const { periods } = usageChart(window, { periods: [usage], step });
      return [periods.length, periods.find(({ costUsd }) => costUsd > 0)?.start];
    };

    expect(chart(makeWindow(1, now), lastHour, "hour")).toEqual([24, lastHour]);
    expect(chart(makeWindow(7, now), "2026-08-11T06:00", "6hours")).toEqual([
      27,
      "2026-08-11T06:00",
    ]);
    expect(chart(makeWindow(7, now), "2026-08-11")).toEqual([7, "2026-08-11"]);
    expect(chart(makeWindow(365, now, "week"), "2026-08-11")).toEqual([53, "2026-08-10"]);
  });
});
