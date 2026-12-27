import { useAtomValue } from "@effect/atom-react";
import type { ModelLabelAccount, ModelLabelTarget } from "@t3tools/client-runtime/model-label";
import { useGT } from "gt-react-native";
import { View } from "react-native";

import { serverEnvironment } from "../state/server";
import { ProviderInstanceIcon } from "./ProviderIcon";
import { AppText as Text } from "./ui/AppText";

/** An account's logo, with the account's initials when the logo alone can't tell. */
export function ModelLabelLogo(props: { account: ModelLabelAccount; size: number }) {
  const { account, size } = props;
  return (
    <ProviderInstanceIcon
      provider={account.driverKind}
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
  const gt = useGT();
  const { account, name, effort } = useAtomValue(serverEnvironment.modelLabelAtom(target));
  return (
    <View className="min-w-0 shrink flex-row items-center gap-1.5">
      <ModelLabelLogo account={account} size={12} />
      <Text className="min-w-0 shrink text-xs text-foreground-muted" numberOfLines={1}>
        {[account.displayName, name ?? gt`Not reported`, effort].filter(Boolean).join(" · ")}
      </Text>
    </View>
  );
}
