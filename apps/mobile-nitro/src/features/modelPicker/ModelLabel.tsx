import { useAtomValue } from "@effect/atom-react";
import type { ModelLabelAccount, ModelLabelTarget } from "@t3tools/client-runtime/model-label";
import { msg } from "gt-i18n";
import { Text, View } from "nitro-ui-renderer";

import { useMessages } from "../../i18n/messages.ts";
import { serverEnvironment } from "../../state/server.ts";
import { useTheme } from "../../ui/theme.ts";
import { ProviderInstanceIcon } from "./ProviderIcon.tsx";

const ROW_LAYOUT = { flexDirection: "row", alignItems: "center", gap: 6, flexShrink: 1 } as const;
const TEXT_LAYOUT = { flexShrink: 1 } as const;

/** An account's logo, with the account's initials when the logo alone can't tell. */
export function ModelLabelLogo(props: {
  readonly account: ModelLabelAccount;
  readonly size: number;
}) {
  const { account, size } = props;
  return (
    <ProviderInstanceIcon
      driver={account.driverKind}
      iconUrl={account.acpRegistryIconUrl}
      size={size}
      displayName={account.displayName}
      accentColor={account.accentColor}
      showBadge={account.badge !== null}
      badgeText={account.badge ?? undefined}
    />
  );
}

/** Which account and model something runs on, as one truncating line. */
export function ModelLabel(target: ModelLabelTarget) {
  const theme = useTheme();
  const m = useMessages();
  const { account, name, effort } = useAtomValue(serverEnvironment.modelLabelAtom(target));
  return (
    <View layout={ROW_LAYOUT}>
      <ModelLabelLogo account={account} size={12} />
      <Text
        fontSize={13}
        color={theme.muted}
        numberOfLines={1}
        iosRenderer="label"
        layout={TEXT_LAYOUT}
      >
        {[account.displayName, name ?? m(msg("Not reported")), effort].filter(Boolean).join(" · ")}
      </Text>
    </View>
  );
}
