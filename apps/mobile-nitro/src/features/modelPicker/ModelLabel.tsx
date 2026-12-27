import { useAtomValue } from "@effect/atom-react";
import type { ModelLabelTarget } from "@t3tools/client-runtime/model-label";
import { msg } from "gt-i18n";
import { Text, View } from "nitro-ui-renderer";

import { useMessages } from "../../i18n/messages.ts";
import { serverEnvironment } from "../../state/server.ts";
import { Pressable } from "../../ui/Pressable.tsx";
import { useTheme } from "../../ui/theme.ts";
import { alert } from "../../ui/uikit.ts";
import { ProviderInstanceIcon } from "./ProviderIcon.tsx";

const ROW_LAYOUT = { flexDirection: "row", alignItems: "center", gap: 6, flexShrink: 1 } as const;
const TEXT_LAYOUT = { flexShrink: 1 } as const;

/** Which account and model something runs on, looked up by its environment and selection. */
export function ModelLabel({
  mode = "row",
  surfaceColor,
  ...target
}: ModelLabelTarget & {
  /** "control" looks like the composer's, "row" also names the account, "inline" does on a tap. */
  mode?: "control" | "row" | "inline" | "logo";
  /** Rings the account badge in the colour behind it. */
  surfaceColor?: string;
}) {
  const theme = useTheme();
  const m = useMessages();
  const { account, name, effort } = useAtomValue(serverEnvironment.modelLabelAtom(target));
  const label = name ?? account.displayName;
  const compactSize = mode === "inline" && account.showBadge ? 14 : 12;
  const logo = (
    <ProviderInstanceIcon
      driver={account.driverKind}
      iconUrl={account.acpRegistryIconUrl}
      size={mode === "control" || mode === "logo" ? 16 : compactSize}
      displayName={account.displayName}
      accentColor={account.accentColor}
      showBadge={account.showBadge}
      badgeText={account.badgeText}
      surfaceColor={surfaceColor ?? (mode === "control" ? theme.cardAlt : theme.screen)}
    />
  );
  if (mode === "logo") return logo;
  if (mode === "inline") {
    return (
      <Pressable
        onPress={() => alert(label, account.displayName)}
        layout={{
          minHeight: 24,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 6,
        }}
      >
        {logo}
        <Text
          fontSize={12}
          color={theme.muted}
          numberOfLines={1}
          iosRenderer="label"
          layout={TEXT_LAYOUT}
        >
          {label}
        </Text>
      </Pressable>
    );
  }
  return (
    <View layout={ROW_LAYOUT}>
      {logo}
      {mode === "row" ? (
        <Text
          fontSize={13}
          color={theme.muted}
          numberOfLines={1}
          iosRenderer="label"
          layout={TEXT_LAYOUT}
        >
          {[account.displayName, name ?? m(msg("Not reported")), effort]
            .filter(Boolean)
            .join(" · ")}
        </Text>
      ) : (
        <>
          <Text
            fontSize={14}
            fontWeight="bold"
            color={theme.foreground}
            numberOfLines={1}
            iosRenderer="label"
            layout={TEXT_LAYOUT}
          >
            {label}
          </Text>
          {effort ? (
            <Text fontSize={14} color={theme.secondary} numberOfLines={1} iosRenderer="label">
              {effort}
            </Text>
          ) : null}
        </>
      )}
    </View>
  );
}
