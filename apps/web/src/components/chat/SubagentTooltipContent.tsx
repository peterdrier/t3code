import type { EnvironmentId } from "@t3tools/contracts/baseSchemas";
import type { OrchestrationProjectShell } from "@t3tools/contracts/orchestrationProject";
import type {
  OrchestrationV2ThreadShell,
  OrchestrationV2TurnItemStatus,
  OrchestrationV2Subagent,
} from "@t3tools/contracts/orchestrationV2";
import type { ProviderDriverKind, ProviderInstanceId } from "@t3tools/contracts/providerInstance";
import {
  resolveSubagentWorkspace,
  subagentCardPreview,
  subagentModelLabelTarget,
} from "@t3tools/client-runtime/state/subagent-display";
import { useGT, useMessages } from "gt-react";
import type { ReactNode } from "react";
import {
  CheckIcon,
  CircleDashedIcon,
  CircleXIcon,
  FolderIcon,
  GitBranchIcon,
  TerminalIcon,
} from "lucide-react";
import { ThreadHoverCard } from "../ThreadHoverCard";
import { MiddleTruncate } from "../ui/middle-truncate";
import { ModelLabel } from "./ModelLabel";
import { cn } from "~/lib/utils";

export function SubagentTooltipContent(props: {
  environmentId: EnvironmentId;
  title: string;
  model: string | null;
  providerInstanceId: ProviderInstanceId;
  origin: OrchestrationV2Subagent["origin"];
  modelSelection?: OrchestrationV2Subagent["modelSelection"];
  driver?: ProviderDriverKind | undefined;
  remoteChild?: OrchestrationV2Subagent["remoteChild"];
  elapsed?: ReactNode;
  /** Leaves out the status and timer when they may be out of date. */
  hideActivity?: boolean;
  parentThread?: Pick<OrchestrationV2ThreadShell, "projectId" | "worktreePath"> | undefined;
  childThread?:
    | Pick<OrchestrationV2ThreadShell, "branch" | "worktreePath" | "modelSelection">
    | undefined;
  parentProject?: Pick<OrchestrationProjectShell, "workspaceRoot"> | undefined;
  childProject?: Pick<OrchestrationProjectShell, "id" | "title" | "workspaceRoot"> | undefined;
  status: OrchestrationV2TurnItemStatus;
  result?: string | null | undefined;
  progress?: string | null | undefined;
}) {
  const gt = useGT();
  const messages = useMessages();
  const selection =
    props.modelSelection ??
    (props.origin === "app_owned" ? props.childThread?.modelSelection : undefined);
  const metadata = resolveSubagentWorkspace(props, messages);
  const hasProjectRow =
    props.parentThread !== undefined &&
    props.childProject !== undefined &&
    props.childProject.id !== props.parentThread.projectId;
  const preview = subagentCardPreview(props);
  const working = ["running", "in_progress", "pending", "waiting"].includes(props.status);
  const failed = ["failed", "error"].includes(props.status);
  const StatusIcon = working
    ? CircleDashedIcon
    : failed
      ? CircleXIcon
      : props.status === "completed"
        ? CheckIcon
        : CircleDashedIcon;
  return (
    <ThreadHoverCard title={props.title}>
      <ModelLabel
        mode="card"
        showEffort
        {...subagentModelLabelTarget(
          props.environmentId,
          {
            ...props,
            // A child moved to another account picked its model there, not here.
            modelSelection:
              selection?.instanceId === props.providerInstanceId ? selection : undefined,
          },
          props,
        )}
      />
      {props.hideActivity ? null : (
        <div className="flex min-w-0 items-center justify-between gap-4">
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-sm font-medium capitalize",
              working
                ? "text-info"
                : failed
                  ? "text-error"
                  : props.status === "completed"
                    ? "text-success"
                    : "text-muted-foreground",
            )}
          >
            <StatusIcon aria-hidden className="size-3 shrink-0" />
            {props.status === "idle"
              ? gt({ context: "subagent status" })`idle`
              : props.status === "pending"
                ? gt({ context: "subagent status" })`pending`
                : props.status === "running"
                  ? gt({ context: "subagent status" })`running`
                  : props.status === "waiting"
                    ? gt({ context: "subagent status" })`waiting`
                    : props.status === "completed"
                      ? gt({ context: "subagent status" })`completed`
                      : props.status === "failed"
                        ? gt({ context: "subagent status" })`failed`
                        : props.status === "cancelled"
                          ? gt({ context: "subagent status" })`cancelled`
                          : props.status === "interrupted"
                            ? gt({ context: "subagent status" })`interrupted`
                            : (props.status as string).replaceAll("_", " ")}
          </span>
          {props.elapsed}
        </div>
      )}
      {metadata.map(({ label, value }, index) => {
        const Icon =
          props.childThread?.branch && !(hasProjectRow && index === 0) ? GitBranchIcon : FolderIcon;
        return (
          <div key={label} className="flex min-w-0 items-center gap-2">
            <Icon aria-hidden className="size-3 shrink-0" />
            <span className="sr-only">{label}</span>
            <MiddleTruncate value={value} className="flex" showTitle={false} />
          </div>
        );
      })}
      {preview ? (
        <div className="flex min-w-0 items-center gap-2">
          <TerminalIcon aria-hidden className="size-3 shrink-0" />
          <MiddleTruncate value={preview} className="flex" showTitle={false} />
        </div>
      ) : null}
    </ThreadHoverCard>
  );
}
