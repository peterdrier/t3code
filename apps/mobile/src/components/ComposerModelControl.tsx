import { useAtomValue } from "@effect/atom-react";
import type { EnvironmentId } from "@t3tools/contracts/baseSchemas";
import type { ModelSelection } from "@t3tools/contracts/modelSelection";
import { useGT, useMessages } from "gt-react-native";
import {
  buildTraitsTriggerDisplay,
  getPromptControlledTraits,
} from "@t3tools/client-runtime/model-traits";
import { resolveProviderOptionDescriptors } from "../lib/providerOptions";
import { serverEnvironment } from "../state/server";
import { AppText as Text } from "./ui/AppText";
import { ComposerInlineControl } from "./ComposerToolbar";
import { ProviderInstanceIcon, providerInstanceNameLabel } from "./ProviderIcon";

export function ComposerModelControl(props: {
  readonly environmentId: EnvironmentId;
  readonly cwd: string | null;
  readonly selection: ModelSelection;
  readonly reportedSelection?: ModelSelection | null | undefined;
  readonly prompt: string;
  readonly surfaceColor: string;
  readonly disabled?: boolean;
  readonly size?: "regular" | "large";
  readonly iconOnly?: boolean;
  readonly onPress: () => void;
}) {
  const gt = useGT();
  const m = useMessages();
  const { environmentId, cwd, selection } = props;
  const { account, name, catalogModel } = useAtomValue(
    serverEnvironment.modelLabelAtom({ environmentId, cwd, selection }),
  );
  const descriptors = resolveProviderOptionDescriptors({
    capabilities: catalogModel?.capabilities,
    selections: selection.options,
  });
  const promptTraits = getPromptControlledTraits(descriptors, props.prompt);
  const summary = buildTraitsTriggerDisplay(
    {
      descriptors,
      primarySelectDescriptorId: promptTraits.primarySelectDescriptor?.id ?? null,
      ultrathinkPromptControlled: promptTraits.ultrathinkPromptControlled,
      modelSelection: selection,
      reportedModelSelection: props.reportedSelection,
    },
    m,
  ).label;
  const { displayName, showBadge } = account;
  const icon = { provider: account.driverKind, iconUrl: account.acpRegistryIconUrl };
  const providerNameLabel = providerInstanceNameLabel({ ...icon, displayName, showBadge });
  const label = name ?? gt`Choose model`;
  return (
    <ComposerInlineControl
      accessibilityLabel={[
        gt`Model and reasoning settings`,
        catalogModel?.name ?? label,
        showBadge ? displayName : null,
        summary,
      ]
        .filter(Boolean)
        .join(", ")}
      size={props.size}
      disabled={props.disabled}
      emphasized
      renderIcon={(size) => (
        <ProviderInstanceIcon
          {...icon}
          displayName={displayName}
          accentColor={account.accentColor}
          badgeText={account.badgeText}
          showBadge={showBadge}
          surfaceColor={props.surfaceColor}
          size={size}
        />
      )}
      label={providerNameLabel ?? label}
      labelEllipsizeMode={providerNameLabel ? "middle" : undefined}
      iconOnly={props.iconOnly}
      suffixWidth={providerNameLabel ? 96 : undefined}
      suffix={
        providerNameLabel ? (
          <Text
            className={
              props.size === "large"
                ? "text-sm text-foreground-muted"
                : "text-xs text-foreground-muted"
            }
            numberOfLines={1}
          >
            {label}
            {summary ? ` · ${summary}` : ""}
          </Text>
        ) : summary ? (
          <Text
            className={
              props.size === "large"
                ? "text-sm text-foreground-muted"
                : "text-xs text-foreground-muted"
            }
            numberOfLines={1}
          >
            {summary}
          </Text>
        ) : undefined
      }
      maxWidth="100%"
      onPress={props.onPress}
    />
  );
}
