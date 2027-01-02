import { useAtomValue } from "@effect/atom-react";
import { subagentModelLabelTarget } from "@t3tools/client-runtime/state/subagent-display";
import type { EnvironmentId, ProjectId } from "@t3tools/contracts/baseSchemas";
import { mSource, msg } from "gt-react";
import { BotIcon, type LucideIcon } from "lucide-react";
import type { MessageResolver } from "../../i18n/messages";
import { cn } from "../../lib/utils";
import { serverEnvironment } from "../../state/server";
import { useModelLabel } from "./ModelLabel";
import { ProviderInstanceIcon } from "./ProviderInstanceIcon";

export function threadRelationshipStatusLabel(
  status: string | null,
  resolve: MessageResolver = mSource,
): string {
  switch (status) {
    case "preparing":
    case "starting":
      return resolve(msg({ context: "agent status" })`Starting`);
    case "running":
    case "in_progress":
      return resolve(msg({ context: "agent status" })`Running`);
    case "pending":
    case "queued":
      return resolve(msg({ context: "agent status" })`Queued`);
    case "waiting":
    case "blocked":
      return resolve(msg({ context: "agent status" })`Waiting`);
    case "completed":
      return resolve(msg({ context: "agent status" })`Done`);
    case "failed":
    case "error":
      return resolve(msg({ context: "agent status" })`Failed`);
    case "cancelled":
    case "interrupted":
      return resolve(msg({ context: "agent status" })`Stopped`);
    case "rolled_back":
      return resolve(msg({ context: "agent status" })`Reverted`);
    case "resolved_native":
      return resolve(msg({ context: "agent status" })`Resolved (native)`);
    case "resolved_portable":
      return resolve(msg({ context: "agent status" })`Resolved (portable)`);
    case "consumed":
      return resolve(msg({ context: "agent status" })`Consumed`);
    case "superseded":
      return resolve(msg({ context: "agent status" })`Superseded`);
    case "idle":
      return resolve(msg({ context: "agent status" })`Idle`);
    default:
      return resolve(msg({ context: "agent status" })`Unknown`);
  }
}

export function ThreadRelationshipIcon({
  environmentId,
  projectId,
  subagent,
  anyInstanceBadge,
  status,
  fallbackIcon: FallbackIcon = BotIcon,
}: {
  environmentId: EnvironmentId;
  projectId?: ProjectId | undefined;
  /** Its account's logo takes the place of the fallback icon. */
  subagent?: Parameters<typeof subagentModelLabelTarget>[1] | undefined;
  /** Whether any row in the same list may draw a badge, when `environmentId` alone can't tell. */
  anyInstanceBadge?: boolean;
  status: string | null;
  fallbackIcon?: LucideIcon;
}) {
  const iconClassName = "size-4 shrink-0 text-muted-foreground";
  const account = useModelLabel(
    subagent && { ...subagentModelLabelTarget(environmentId, subagent), projectId },
  )?.account;
  const hasBadges = useAtomValue(serverEnvironment.hasAccountBadgesAtom(environmentId));
  return (
    <span className="relative inline-flex h-4 min-w-4 shrink-0 items-center justify-center">
      {account ? (
        <ProviderInstanceIcon
          {...account}
          size="compact"
          iconClassName={iconClassName}
          className="z-auto"
        />
      ) : (
        <FallbackIcon className={iconClassName} />
      )}
      <span
        className={cn(
          "absolute left-3 size-2 rounded-full border-2 border-card",
          hasBadges || anyInstanceBadge || account?.showBadge ? "-top-1" : "-bottom-1",
          status === "running" ||
            status === "in_progress" ||
            status === "pending" ||
            status === "waiting"
            ? "bg-info"
            : status === "failed" || status === "error"
              ? "bg-destructive"
              : status === "completed"
                ? "bg-success"
                : "bg-muted-foreground/45",
        )}
        aria-hidden="true"
      />
    </span>
  );
}
