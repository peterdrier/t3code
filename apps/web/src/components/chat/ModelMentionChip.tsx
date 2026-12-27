import { useGT } from "gt-react";
import type { EnvironmentId } from "@t3tools/contracts/baseSchemas";
import type { ProviderDriverKind, ProviderInstanceId } from "@t3tools/contracts/providerInstance";
import * as Option from "effect/Option";
import * as Atom from "effect/reactivity/Atom";

import { useModelLabel } from "~/state/modelLabel";
import { serverEnvironment } from "~/state/server";
import { contextChipAccentWithHueOf } from "~/themePalette";
import { ContextChipPopover } from "../contextChipParts";
import { ProviderInstanceIcon, providerLogoColor } from "./ProviderInstanceIcon";
import { getDisplayModelName } from "./providerIconUtils";

export function modelMentionKey(instanceId: string, model: string): string {
  return `${instanceId}\u0000${model}`;
}

// Keeps its identity until the environment's models change, so status pushes don't reconcile the composer.
export const modelMentionKeysAtom = Atom.family((environmentId: string) =>
  Atom.make((get): ReadonlySet<string> => {
    const config = environmentId
      ? get(serverEnvironment.configValueAtom(environmentId as EnvironmentId))
      : null;
    const next = new Set(
      config?.providers.flatMap((provider) =>
        provider.models.map((option) => modelMentionKey(provider.instanceId, option.slug)),
      ),
    );
    const previous = Option.getOrNull(get.self<ReadonlySet<string>>());
    return previous && previous.size === next.size && [...next].every((key) => previous.has(key))
      ? previous
      : next;
  }).pipe(Atom.withLabel("model-mention-keys")),
);

function logoAccent(driverKind: ProviderDriverKind): string | undefined {
  const color = providerLogoColor(driverKind);
  return (color && contextChipAccentWithHueOf("model", color)) || undefined;
}

export function ModelMentionChip(props: {
  environmentId: EnvironmentId | null;
  instanceId: string;
  model: string;
  source: string;
}) {
  const gt = useGT();
  const { model } = props;
  // Typed by anyone in a message, so it can be longer than an ID may be. It is only looked up.
  const instanceId = props.instanceId as ProviderInstanceId;
  const details = useModelLabel(
    props.environmentId
      ? { environmentId: props.environmentId, selection: { instanceId, model } }
      : null,
  );
  // Only a model the account lists by this exact slug becomes a chip.
  if (!details?.account || details.catalogModel?.slug !== model) return props.source;
  const { account, catalogModel } = details;
  const label = getDisplayModelName(catalogModel);
  const accent = logoAccent(account.driverKind);
  return (
    <ContextChipPopover
      kind="neutral"
      accent={accent}
      icon={
        <ProviderInstanceIcon
          driverKind={account.driverKind}
          displayName={account.displayName}
          acpRegistryAgentId={account.acpRegistryAgentId}
          acpRegistryIconUrl={account.acpRegistryIconUrl}
          className="z-auto"
          iconClassName="size-[1em]"
        />
      }
      label={label}
      accessibleLabel={gt`Model ${{ label }}`}
      copyMarkdown={props.source}
    >
      <div className="space-y-1 p-2 text-sm">
        <p className="font-medium">{label}</p>
        <p className="text-muted-foreground">{catalogModel.subProvider ?? account.displayName}</p>
        <p className="font-mono text-xs text-muted-foreground">{props.source}</p>
      </div>
    </ContextChipPopover>
  );
}
