import { useAtomValue } from "@effect/atom-react";
import { toServerClock } from "@t3tools/client-runtime/clock";
import {
  formatProviderSubagentStatus,
  type ProviderSubagentStatus,
} from "@t3tools/client-runtime/state/thread-execution";
import type { EnvironmentId, ThreadId } from "@t3tools/contracts/baseSchemas";
import type { ModelSelection } from "@t3tools/contracts/modelSelection";
import { isOrchestrationV2WorkActive } from "@t3tools/contracts/orchestrationV2";
import { useGT, useMessages } from "gt-react-native";
import { useState } from "react";
import { View } from "react-native";

import { AppText as Text } from "../../components/ui/AppText";
import { ModelLabelLogo } from "../../components/ModelLabel";
import { Button } from "../../components/ui/Button";
import { serverEnvironment } from "../../state/server";
import { NativeChildWorkSheet } from "./NativeChildWorkSheet";
import { ReadOnlyComposerBar } from "./ReadOnlyComposerBar";
import { useVisibleSecondClock } from "./use-visible-second-clock";

export function ProviderSubagentBar(props: {
  readonly environmentId: EnvironmentId;
  readonly threadId: ThreadId;
  readonly cwd: string | null;
  readonly modelSelection: ModelSelection;
  readonly reportedModelSelection: ModelSelection | null;
  readonly status: ProviderSubagentStatus | null;
  readonly onOpenParent: (() => void) | null;
}) {
  const gt = useGT();
  const messages = useMessages();
  const [inspecting, setInspecting] = useState(false);
  const { environmentId, threadId, status } = props;
  const { account, name, effort } = useAtomValue(
    serverEnvironment.modelLabelAtom({
      environmentId,
      cwd: props.cwd,
      selection: props.modelSelection,
      reportedSelection: props.reportedModelSelection,
    }),
  );
  // T3 reads this provider's children on demand instead of streaming them.
  const canInspect = account.driverKind === "antigravity";
  const live = status !== null && isOrchestrationV2WorkActive(status.status);
  const nowMs = toServerClock(environmentId, useVisibleSecondClock(live));
  const visibleStatus = formatProviderSubagentStatus(status, nowMs, messages);
  const statusLabel = live
    ? formatProviderSubagentStatus({ ...status, startedAt: null }, 0, messages)
    : visibleStatus;
  const modelDescription = [name, effort].filter(Boolean).join(", ");

  return (
    <ReadOnlyComposerBar>
      <View
        accessible
        accessibilityLabel={gt`${{ modelDescription }} subagent, ${{ statusLabel }}. It runs on its own and cannot take messages.`}
        className="min-w-0 flex-1 gap-0.5"
      >
        <View className="min-w-0 flex-row items-center gap-1.5">
          <ModelLabelLogo account={account} size={16} />
          <Text numberOfLines={1} className="min-w-0 shrink font-t3-bold text-sm text-foreground">
            {name ?? account.displayName}
          </Text>
          {effort === null ? null : (
            <Text
              numberOfLines={1}
              className="shrink-0 font-sans text-sm text-foreground-secondary"
            >
              {effort}
            </Text>
          )}
        </View>
        <Text
          numberOfLines={1}
          className="font-sans text-xs text-foreground-secondary"
          style={{ fontVariant: ["tabular-nums"] }}
        >
          {visibleStatus}
        </Text>
      </View>
      {canInspect ? (
        <Button
          label={gt({ context: "noun, opens the subagent's work log" })`Work`}
          tone="secondary"
          onPress={() => setInspecting(true)}
        />
      ) : null}
      {props.onOpenParent ? (
        <Button label={gt`Open parent`} tone="secondary" onPress={props.onOpenParent} />
      ) : null}
      {inspecting ? (
        <NativeChildWorkSheet
          environmentId={environmentId}
          threadId={threadId}
          onClose={() => setInspecting(false)}
        />
      ) : null}
    </ReadOnlyComposerBar>
  );
}
