import { useAtomValue } from "@effect/atom-react";
import type { ModelLabelTarget } from "@t3tools/client-runtime/model-label";
import { useGT } from "gt-react-native";
import { Pressable, View } from "react-native";

import { serverEnvironment } from "../state/server";
import { ProviderInstanceIcon } from "./ProviderIcon";
import { AppText as Text } from "./ui/AppText";
import * as Dialog from "./ui/Dialog";

/** Which account and model something runs on, looked up by its environment and selection. */
export function ModelLabel({
  mode = "row",
  surfaceClassName,
  ...target
}: ModelLabelTarget & {
  /** "control" looks like the composer's, "row" also names the account, "inline" does on a tap. */
  mode?: "control" | "row" | "inline" | "logo";
  /** Rings the account badge in the colour behind it. */
  surfaceClassName?: string;
}) {
  const gt = useGT();
  const { account, name, effort } = useAtomValue(serverEnvironment.modelLabelAtom(target));
  const label = name ?? account.displayName;
  const compactSize = mode === "inline" && account.showBadge ? 14 : 12;
  const logo = (
    <ProviderInstanceIcon
      provider={account.driverKind}
      iconUrl={account.acpRegistryIconUrl}
      size={mode === "control" || mode === "logo" ? 16 : compactSize}
      displayName={account.displayName}
      accentColor={account.accentColor}
      showBadge={account.showBadge}
      badgeText={account.badgeText}
      surfaceClassName={
        surfaceClassName ?? (mode === "control" ? "border-card-alt" : "border-screen")
      }
    />
  );
  if (mode === "logo") return logo;
  if (mode === "inline") {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint={gt`Show provider account`}
        className="min-h-6 max-w-full flex-row items-center justify-center gap-1.5"
        hitSlop={{ top: 8, bottom: 8 }}
        onPress={() => Dialog.alert(label, account.displayName)}
      >
        {logo}
        <Text numberOfLines={1} className="shrink text-xs text-foreground-muted">
          {label}
        </Text>
      </Pressable>
    );
  }
  return (
    <View className="min-w-0 shrink flex-row items-center gap-1.5">
      {logo}
      {mode === "row" ? (
        <Text className="min-w-0 shrink text-xs text-foreground-muted" numberOfLines={1}>
          {[account.displayName, name ?? gt`Not reported`, effort].filter(Boolean).join(" · ")}
        </Text>
      ) : (
        <>
          <Text numberOfLines={1} className="min-w-0 shrink font-t3-bold text-sm text-foreground">
            {label}
          </Text>
          {effort ? (
            <Text
              numberOfLines={1}
              className="shrink-0 font-sans text-sm text-foreground-secondary"
            >
              {effort}
            </Text>
          ) : null}
        </>
      )}
    </View>
  );
}
