import { useAtomValue } from "@effect/atom-react";
import { scopeThreadRef } from "@t3tools/client-runtime/environment";
import type { ModelLabelTarget } from "@t3tools/client-runtime/model-label";
import type { EnvironmentThreadShell } from "@t3tools/client-runtime/state/shell";
import {
  resolveSubagentWorkspace,
  subagentModelLabelTarget,
} from "@t3tools/client-runtime/state/subagent-display";
import { isActiveSubagentStatus } from "@t3tools/client-runtime/state/subagentRuntime";
import type { EnvironmentId, ProjectId } from "@t3tools/contracts/baseSchemas";
import type { OrchestrationProjectShell } from "@t3tools/contracts/orchestrationProject";
import type {
  OrchestrationV2Subagent,
  OrchestrationV2ThreadShell,
} from "@t3tools/contracts/orchestrationV2";
import { deriveSubagentElapsedMs } from "@t3tools/shared/orchestrationTiming";
import { formatDuration, formatLiveDuration } from "@t3tools/shared/orchestrationTimingCopy";
import * as Atom from "effect/reactivity/Atom";
import { msg } from "gt-i18n";
import { Text, View } from "nitro-ui-renderer";

import { useFormattingLocale, useMessages } from "../../i18n/messages.ts";
import { useElapsedClock } from "../../lib/useSecondClock.ts";
import { serverEnvironment } from "../../state/server.ts";
import { environmentThreadShells, projectAtomOrNone } from "../../state/threads.ts";
import { TABULAR_FONT } from "../../ui/fonts.ts";
import { Icon } from "../../ui/Icon.tsx";
import { type Theme, useTheme } from "../../ui/theme.ts";
import { ModelLabel } from "../modelPicker/ModelLabel.tsx";
import type { SubagentRowTone } from "./threadAgentsPresentation.ts";

type MetaSubagent = Pick<
  OrchestrationV2Subagent,
  "threadId" | "childThreadId" | "model" | "modelSelection" | "providerInstanceId" | "remoteChild"
> & {
  readonly driver?: OrchestrationV2Subagent["driver"] | undefined;
};

const NO_THREAD_SHELL_ATOM = Atom.make<EnvironmentThreadShell | null>(null);
const SHRINK = { flexShrink: 1 } as const;
const SEGMENT_LAYOUT = {
  flexDirection: "row",
  alignItems: "center",
  gap: 6,
  flexShrink: 1,
} as const;
const DOT_LAYOUT = { width: 8, height: 8 } as const;
const HALO_LAYOUT = {
  width: 14,
  height: 14,
  alignItems: "center",
  justifyContent: "center",
} as const;

export function toneColor(theme: Theme, tone: SubagentRowTone): string {
  switch (tone) {
    case "needsYou":
      return theme.warningForeground;
    case "working":
      return theme.working;
    case "completed":
      return theme.online;
    case "failed":
      return theme.closed;
    case "stopped":
      return theme.muted;
  }
}

/** apps/mobile's SubagentStatusDot in a sheet: a still, translucent ring marks a running agent. */
export function SubagentStatusDot(props: { readonly tone: SubagentRowTone }) {
  const theme = useTheme();
  const dot = (
    <View
      layout={DOT_LAYOUT}
      style={{ background: toneColor(theme, props.tone), cornerRadius: 4 }}
    />
  );
  return props.tone === "working" ? (
    <View layout={HALO_LAYOUT} style={{ background: theme.workingHalo, cornerRadius: 7 }}>
      {dot}
    </View>
  ) : (
    dot
  );
}

/** One segment of a row's metadata line. `shrink` lets it truncate when the line runs out of room. */
export function MetaText(props: {
  readonly tabular?: boolean;
  readonly children: string;
  readonly color?: string;
  readonly medium?: boolean;
  readonly shrink?: boolean;
}) {
  const theme = useTheme();
  return (
    <Text
      fontSize={13}
      {...(props.tabular ? { font: TABULAR_FONT } : {})}
      fontWeight={props.medium === true ? "medium" : "regular"}
      color={props.color ?? theme.muted}
      numberOfLines={1}
      iosRenderer="label"
      {...(props.shrink === true ? { layout: SHRINK } : {})}
    >
      {props.children}
    </Text>
  );
}

export function MetaSeparator() {
  return <MetaText>·</MetaText>;
}

type ElapsedTiming = Parameters<typeof deriveSubagentElapsedMs>[0];

/** Elapsed time after a separator. Only active rows subscribe to the live clock. */
export function MetaElapsed(props: {
  readonly environmentId: EnvironmentId;
  readonly timing: ElapsedTiming;
}) {
  if (isActiveSubagentStatus(props.timing.status)) {
    return <LiveMetaElapsed environmentId={props.environmentId} timing={props.timing} />;
  }
  return <SettledMetaElapsed timing={props.timing} />;
}

function SettledMetaElapsed(props: { readonly timing: ElapsedTiming }) {
  const m = useMessages();
  const elapsedMs = deriveSubagentElapsedMs(props.timing, 0);
  return elapsedMs === null || elapsedMs === 0 ? null : (
    <>
      <MetaSeparator />
      <MetaText>{formatDuration(elapsedMs, m)}</MetaText>
    </>
  );
}

function LiveMetaElapsed(props: {
  readonly environmentId: EnvironmentId;
  readonly timing: ElapsedTiming;
}) {
  const m = useMessages();
  const locale = useFormattingLocale();
  const nowMs = useElapsedClock(
    props.environmentId,
    props.timing.startedAt ? Date.parse(props.timing.startedAt) : null,
  );
  const elapsedMs = deriveSubagentElapsedMs(props.timing, nowMs);
  return elapsedMs === null ? null : (
    <>
      <MetaSeparator />
      <MetaText tabular>{formatLiveDuration(elapsedMs, m, locale)}</MetaText>
    </>
  );
}

export interface HoistedSubagentMetadataContext {
  readonly parentShell: OrchestrationV2ThreadShell | null;
  readonly childShell: OrchestrationV2ThreadShell | null;
  readonly projectsById: ReadonlyMap<ProjectId, OrchestrationProjectShell>;
  /** The screen names the model once, for all its rows. The segments then bring their separator. */
  readonly modelNamedOnce?: boolean;
}

/** Provider, model and workspace, as segments of a metadata line the caller lays out. */
export function SubagentMetadataSegments(props: {
  readonly environmentId: EnvironmentId;
  readonly subagent: MetaSubagent;
  readonly hoisted?: HoistedSubagentMetadataContext;
}) {
  const { hoisted } = props;
  if (hoisted === undefined) return <SubscribedSubagentMetadataSegments {...props} />;
  const shells = {
    parent: hoisted.parentShell ?? undefined,
    child: hoisted.childShell ?? undefined,
    parentProject: hoisted.parentShell
      ? (hoisted.projectsById.get(hoisted.parentShell.projectId) ?? null)
      : null,
    childProject: hoisted.childShell
      ? (hoisted.projectsById.get(hoisted.childShell.projectId) ?? null)
      : null,
    modelNamedOnce: hoisted.modelNamedOnce === true,
  };
  return <ResolvedSubagentMetadataSegments {...props} {...shells} />;
}

function SubscribedSubagentMetadataSegments(props: {
  readonly environmentId: EnvironmentId;
  readonly subagent: MetaSubagent;
}) {
  const { environmentId, subagent } = props;
  const parent = useAtomValue(
    environmentThreadShells.quietThreadShellAtom(scopeThreadRef(environmentId, subagent.threadId)),
  )?.source;
  const child = useAtomValue(
    subagent.childThreadId === null
      ? NO_THREAD_SHELL_ATOM
      : environmentThreadShells.quietThreadShellAtom(
          scopeThreadRef(environmentId, subagent.childThreadId),
        ),
  )?.source;
  const parentProject = useAtomValue(projectAtomOrNone(environmentId, parent?.projectId));
  const childProject = useAtomValue(projectAtomOrNone(environmentId, child?.projectId));
  return (
    <ResolvedSubagentMetadataSegments
      {...props}
      parent={parent}
      child={child}
      parentProject={parentProject}
      childProject={childProject}
    />
  );
}

function EffortSegment(target: ModelLabelTarget) {
  const { effort } = useAtomValue(serverEnvironment.modelLabelAtom(target));
  return effort ? (
    <>
      <MetaSeparator />
      <MetaText shrink>{effort}</MetaText>
    </>
  ) : null;
}

function ResolvedSubagentMetadataSegments(props: {
  readonly environmentId: EnvironmentId;
  readonly subagent: MetaSubagent;
  readonly parent: OrchestrationV2ThreadShell | undefined;
  readonly child: OrchestrationV2ThreadShell | undefined;
  readonly parentProject: OrchestrationProjectShell | null;
  readonly childProject: OrchestrationProjectShell | null;
  readonly modelNamedOnce?: boolean;
}) {
  const { parent, child, parentProject, childProject } = props;
  const theme = useTheme();
  const m = useMessages();
  const threads = { parentThread: parent, childThread: child, parentProject, childProject };
  const target = subagentModelLabelTarget(props.environmentId, props.subagent, threads);
  const branchLabel = m(msg({ context: "field label" })`Branch`);
  return (
    <>
      {props.modelNamedOnce ? <EffortSegment {...target} /> : <ModelLabel {...target} />}
      {resolveSubagentWorkspace(threads, m).map(({ label, value }) => (
        <View key={label} layout={SEGMENT_LAYOUT}>
          <MetaSeparator />
          <Icon
            name={label === branchLabel ? "arrow.triangle.branch" : "folder"}
            size={11}
            color={theme.iconMuted}
          />
          <MetaText shrink>{value}</MetaText>
        </View>
      ))}
    </>
  );
}
