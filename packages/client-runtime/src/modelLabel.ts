import type { EnvironmentId } from "@t3tools/contracts/baseSchemas";
import { PROVIDER_DISPLAY_NAMES } from "@t3tools/contracts/model";
import type { ModelSelection } from "@t3tools/contracts/modelSelection";
import type { ProviderDriverKind } from "@t3tools/contracts/providerInstance";
import type { ServerConfig, ServerProvider, ServerProviderModel } from "@t3tools/contracts/server";
import {
  formatModelSlugName,
  getModelSelectionBooleanOptionValue,
  getModelSelectionStringOptionValue,
  resolveSelectableModel,
} from "@t3tools/shared/model";
import * as Equal from "effect/Equal";
import * as Atom from "effect/reactivity/Atom";

import { serviceTierSpeed } from "./modelTraits.ts";
import { resolveModelShortName } from "./providerClients.ts";
import { resolveProvidersForCwd } from "./providerSkills.ts";
import {
  normalizeProviderAccentColor,
  resolveProviderInstanceDisplayName,
  resolveProviderInstanceInitials,
  shouldShowInstanceBadge,
} from "./state/providerInstanceDisplay.ts";
import { formatModelSelectionEffort } from "./state/threadExecution.ts";
import { acpRegistryAgentIdFor } from "./state/threadListEnvironments.ts";

type NamedModel = Pick<ServerProviderModel, "name" | "shortName" | "subProvider">;

function stripLeadingQualifier(value: string, qualifier: string | null | undefined): string {
  const trimmedQualifier = qualifier?.trim();
  if (!trimmedQualifier) return value;
  const escaped = trimmedQualifier.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return value.replace(new RegExp(`^${escaped}(?:\\s*[.:/-]\\s*|\\s+)`, "iu"), "").trim() || value;
}

/** The model's own name, without the sub-provider it is grouped under. */
export function getDisplayModelName(model: NamedModel): string {
  return stripLeadingQualifier(model.name, model.subProvider);
}

/** The short name a control or row shows when the provider's logo is beside it. */
export function getTriggerDisplayModelName(
  model: NamedModel,
  driverKind: ProviderDriverKind | null | undefined,
): string {
  return stripLeadingQualifier(
    resolveModelShortName(model, driverKind) ?? model.name,
    model.subProvider,
  );
}

/** An account, and what was picked on it as far as that is known. */
type LabelSelection = Pick<ModelSelection, "instanceId" | "options"> & {
  readonly model?: string | undefined;
};

/** The selection's explicit speed, never the model's default. */
function selectedSpeed(model: ServerProviderModel | undefined, selection: ModelSelection) {
  if (getModelSelectionBooleanOptionValue(selection, "fastMode")) return "fast";
  const saved = getModelSelectionStringOptionValue(selection, "serviceTier");
  const tier = model?.capabilities?.optionDescriptors?.find(({ id }) => id === "serviceTier");
  return tier?.type === "select"
    ? serviceTierSpeed(tier.options.find(({ id }) => id === saved))
    : null;
}

/**
 * What to call a model anywhere it is named. Providers report dated IDs and aliases, so this looks
 * them up in the catalog before falling back to the ID itself, tidied.
 */
export function resolveModelLabel(
  provider: Pick<ServerProvider, "driver" | "models"> | null | undefined,
  reportedModel: string | null | undefined,
  selection?: LabelSelection | null,
  reportedSelection?: ModelSelection | null,
  defaultEffort?: boolean,
) {
  const requested = reportedModel?.trim() || selection?.model?.trim();
  if (!requested) return { name: null, effort: null, speed: null, catalogModel: undefined };
  const slugOf = (model: string | undefined) =>
    (provider && resolveSelectableModel(provider.driver, model, provider.models)) || model?.trim();
  const listed = (slug: string | undefined) =>
    provider?.models.find((model) => model.slug === slug);
  const selected = slugOf(selection?.model);
  const catalogModel =
    listed(slugOf(requested)) ??
    // A reported ID can extend a listed one, such as with the effort.
    (selected && requested.startsWith(selected) ? listed(selected) : undefined);
  const model = catalogModel?.slug ?? requested;
  // Saved options belong to the model picked, not to another one the provider ran.
  const picked = selection && selected === model ? { ...selection, model } : null;
  return {
    name: getTriggerDisplayModelName(
      catalogModel ?? { name: formatModelSlugName(requested) },
      provider?.driver,
    ),
    effort:
      picked &&
      formatModelSelectionEffort(
        picked,
        catalogModel,
        reportedSelection && { ...reportedSelection, model: slugOf(reportedSelection.model) ?? "" },
        defaultEffort,
      ),
    speed: picked && selectedSpeed(catalogModel, picked),
    /** Undefined for a model the account doesn't list. */
    catalogModel,
  };
}

/** What draws an account's logo. */
export interface ModelLabelAccount {
  readonly driverKind: ProviderDriverKind;
  readonly displayName: string;
  readonly accentColor?: string | undefined;
  readonly acpRegistryIconUrl?: string | undefined;
  /** Its logo alone can't say which account it is, so its initials go with it. */
  readonly showBadge: boolean;
  readonly badgeText?: string | undefined;
}

export interface ModelLabelTarget {
  readonly environmentId: EnvironmentId | null;
  readonly selection: LabelSelection;
  /** The model a provider said it ran, when that can differ from the one picked. */
  readonly reportedModel?: string | null | undefined;
  /** Options the provider said it ran with, for those the selection leaves unset. */
  readonly reportedSelection?: ModelSelection | null | undefined;
  /** For what runs next: names the model's own effort when none was picked, as the composer does. */
  readonly defaultEffort?: boolean | undefined;
  /** A project's own provider config can add models only its folder lists. */
  readonly cwd?: string | null | undefined;
  /** Draws the logo when the environment no longer has the account. */
  readonly driver?: ProviderDriverKind | undefined;
}

export function createModelLabelAtoms(
  configValueAtom: (environmentId: EnvironmentId | null) => Atom.Atom<ServerConfig | null>,
) {
  const accountsAtom = Atom.family((environmentId: EnvironmentId | null) =>
    Atom.make((get) => {
      const config = get(configValueAtom(environmentId));
      const entries = (config?.providers ?? []).map((provider) => ({
        provider,
        instanceId: provider.instanceId,
        driverKind: provider.driver,
        displayName: resolveProviderInstanceDisplayName(provider),
        accentColor: normalizeProviderAccentColor(provider.accentColor),
        enabled: provider.enabled,
        acpRegistryAgentId: acpRegistryAgentIdFor(config?.settings, provider),
      }));
      return new Map(
        entries.map((entry) => {
          const { provider, instanceId, driverKind, displayName, accentColor } = entry;
          const account = {
            driverKind,
            displayName,
            accentColor,
            acpRegistryIconUrl: provider.iconUrl,
            showBadge: shouldShowInstanceBadge(entry, entries),
            badgeText: resolveProviderInstanceInitials(entry, entries),
          };
          return [instanceId, { provider, account }];
        }),
      );
    }).pipe(Atom.withLabel(`model-label-accounts:${environmentId}`)),
  );
  /** Status dots move off the badges' corner in every row at once, so a list keeps them aligned. */
  const hasAccountBadgesAtom = Atom.family((environmentId: EnvironmentId) =>
    Atom.make((get) =>
      [...get(accountsAtom(environmentId)).values()].some(({ account }) => account.showBadge),
    ).pipe(Atom.withLabel(`model-label-badges:${environmentId}`)),
  );
  /**
   * How to name what something runs on, by its environment and selection. Labels naming the same
   * model share one lookup, and equal results keep their identity, so provider status pushes don't
   * rerender them.
   */
  const modelLabelAtom = Atom.family((target: ModelLabelTarget) =>
    Atom.make((get) => {
      const { selection } = target;
      const known = get(accountsAtom(target.environmentId)).get(selection.instanceId);
      const provider = known && resolveProvidersForCwd([known.provider], target.cwd)[0];
      // A driver's default account has the driver's own ID.
      const driverKind = target.driver ?? (selection.instanceId as string as ProviderDriverKind);
      const account: ModelLabelAccount = known?.account ?? {
        driverKind,
        displayName: PROVIDER_DISPLAY_NAMES[driverKind] ?? selection.instanceId,
        showBadge: false,
      };
      return {
        account,
        ...resolveModelLabel(
          provider,
          target.reportedModel,
          selection,
          target.reportedSelection,
          target.defaultEffort,
        ),
      };
    }).pipe(Atom.withEquality(Equal.equals), Atom.withLabel("model-label")),
  );
  return { modelLabelAtom, hasAccountBadgesAtom };
}
