import { useAtomValue } from "@effect/atom-react";
import { toServerClock } from "@t3tools/client-runtime/clock";
import {
  formatProviderSubagentStatus,
  type ProviderSubagentStatus,
} from "@t3tools/client-runtime/state/thread-execution";
import type { EnvironmentId, ThreadId } from "@t3tools/contracts/baseSchemas";
import type { ModelSelection } from "@t3tools/contracts/modelSelection";
import { isOrchestrationV2WorkActive } from "@t3tools/contracts/orchestrationV2";
import { msg } from "gt-i18n";
import { type StackNavigationProp, useNavigation } from "nitro-ui-navigation";
import { MaskedView, Text, View } from "nitro-ui-renderer";

import { useMessages } from "../../i18n/messages.ts";
import { useSecondClock } from "../../lib/useSecondClock.ts";
import type { DetailRoutes } from "../../routes.ts";
import { serverEnvironment } from "../../state/server.ts";
import { TABULAR_FONT } from "../../ui/fonts.ts";
import { Button } from "../../ui/Button.tsx";
import { useTheme } from "../../ui/theme.ts";
import { ModelLabel } from "../modelPicker/ModelLabel.tsx";
import { ReadOnlyComposerBar } from "./ReadOnlyComposerBar.tsx";

/**
 * apps/mobile's ProviderSubagentBar: stands in for the composer on provider-native subagent
 * threads, showing model/status, an optional "Work" inspector sheet, and "Open parent".
 */
export function ProviderSubagentBar(props: {
  readonly environmentId: EnvironmentId;
  readonly threadId: ThreadId;
  readonly cwd: string | null;
  readonly modelSelection: ModelSelection;
  readonly status: ProviderSubagentStatus | null;
  readonly onOpenParent: (() => void) | null;
}) {
  const theme = useTheme();
  const m = useMessages();
  const navigation = useNavigation<StackNavigationProp<DetailRoutes>>();
  const { environmentId, threadId, status } = props;
  const target = { environmentId, cwd: props.cwd, selection: props.modelSelection };
  const { account } = useAtomValue(serverEnvironment.modelLabelAtom(target));
  const live = status !== null && isOrchestrationV2WorkActive(status.status);
  const nowMs = toServerClock(environmentId, useSecondClock(live));
  const visibleStatus = formatProviderSubagentStatus(status, nowMs, m);
  const statusLabel = live
    ? formatProviderSubagentStatus({ ...status, startedAt: null }, 0, m)
    : visibleStatus;

  return (
    <ReadOnlyComposerBar>
      <View layout={{ flex: 1, minWidth: 0, gap: 2 }}>
        <ModelLabel mode="control" {...target} />
        {/* Nitro Text has no accessibilityLabel. The mask keeps the clock outside VoiceOver's tree. */}
        <MaskedView
          // Android applies the mask only to a view that has a background.
          style={{ background: "#00000000" }}
          maskElement={
            <Text font={TABULAR_FONT} fontSize={12} numberOfLines={1} iosRenderer="label">
              {visibleStatus}
            </Text>
          }
        >
          <Text
            fontSize={12}
            numberOfLines={1}
            iosRenderer="label"
            color="#00000000"
            style={{ background: theme.secondary }}
          >
            {m(msg`${{ statusLabel }}. It runs on its own and cannot take messages.`)}
          </Text>
        </MaskedView>
      </View>
      {/* T3 reads this provider's children on demand instead of streaming them. */}
      {account.driverKind === "antigravity" ? (
        <Button
          label={m(msg({ context: "noun, opens the subagent's work log" })`Work`)}
          tone="secondary"
          compact
          onPress={() => navigation.push("NativeChildWork", { environmentId, threadId })}
        />
      ) : null}
      {props.onOpenParent ? (
        <Button
          label={m(msg("Open parent"))}
          tone="secondary"
          compact
          onPress={props.onOpenParent}
        />
      ) : null}
    </ReadOnlyComposerBar>
  );
}
