import { useAtomValue } from "@effect/atom-react";
import { toServerClock } from "@t3tools/client-runtime/clock";
import {
  formatProviderSubagentStatus,
  type ProviderSubagentStatus,
} from "@t3tools/client-runtime/state/thread-execution";
import type { EnvironmentId } from "@t3tools/contracts/baseSchemas";
import type { ModelSelection } from "@t3tools/contracts/modelSelection";
import { isOrchestrationV2WorkActive } from "@t3tools/contracts/orchestrationV2";
import { T, useGT, useMessages } from "gt-react";
import { ArrowUpLeftIcon } from "lucide-react";
import type { ReactNode } from "react";

import { tickTextContent } from "~/lib/tickTextContent";
import { serverEnvironment } from "~/state/server";
import { Button } from "../ui/button";
import { ModelLabel } from "./ModelLabel";
import {
  ReadOnlyComposerBar,
  ReadOnlyComposerLead,
  ReadOnlyComposerStatus,
} from "./ReadOnlyComposerBar";

export function ProviderSubagentBar(props: {
  readonly environmentId: EnvironmentId;
  readonly cwd: string | null;
  readonly modelSelection: ModelSelection;
  readonly reportedModelSelection: ModelSelection | null;
  readonly status: ProviderSubagentStatus | null;
  readonly onOpenParent: (() => void) | null;
  readonly actions?: ReactNode;
}) {
  const { environmentId, status } = props;
  const gt = useGT();
  const messages = useMessages();
  const live = status !== null && isOrchestrationV2WorkActive(status.status);
  const target = {
    environmentId,
    cwd: props.cwd,
    selection: props.modelSelection,
    reportedSelection: props.reportedModelSelection,
  };
  const { name, effort } = useAtomValue(serverEnvironment.modelLabelAtom(target));
  const modelDescription = [name, effort].filter(Boolean).join(", ");
  const announcement = formatProviderSubagentStatus(
    status === null ? null : { ...status, startedAt: null },
    0,
    messages,
  );

  return (
    <ReadOnlyComposerBar
      actions={
        <>
          <span role="status" className="sr-only">
            {gt`${{ model: modelDescription }} subagent: ${{ status: announcement }}`}
          </span>
          <span className="shrink-0 text-muted-foreground @max-[640px]/composer-surface:sr-only">
            <T>Runs on its own</T>
          </span>
          {props.actions}
          {props.onOpenParent ? (
            <Button size="sm" variant="ghost" onClick={props.onOpenParent}>
              <ArrowUpLeftIcon />
              <span className="@max-[320px]/composer-surface:sr-only">
                <T>Open parent</T>
              </span>
            </Button>
          ) : null}
        </>
      }
    >
      <ReadOnlyComposerLead>
        <ModelLabel {...target} showEffort />
      </ReadOnlyComposerLead>
      <ReadOnlyComposerStatus
        ref={tickTextContent(
          (nowMs) =>
            formatProviderSubagentStatus(status, toServerClock(environmentId, nowMs), messages),
          live,
        )}
        aria-hidden
      />
    </ReadOnlyComposerBar>
  );
}
