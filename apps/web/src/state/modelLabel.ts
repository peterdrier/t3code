import { useAtomValue } from "@effect/atom-react";
import { resolveProvidersForCwd } from "@t3tools/client-runtime/providerSkills";
import { resolveModelLabel } from "@t3tools/client-runtime/model-label";
import { formatSubagentEffort } from "@t3tools/client-runtime/state/thread-execution";
import type { EnvironmentId } from "@t3tools/contracts/baseSchemas";
import type { ModelSelection } from "@t3tools/contracts/modelSelection";
import type { ServerProviderModel } from "@t3tools/contracts/server";
import * as Equal from "effect/Equal";
import * as Atom from "effect/reactivity/Atom";

import {
  brandProviderInstanceEntries,
  deriveProviderInstanceEntries,
  resolveProviderInstanceInitials,
  shouldShowInstanceBadge,
  type ProviderInstanceEntry,
} from "~/providerInstances";
import { providersIgnoringCheckedAtAtom, serverEnvironment } from "./server";

/** What draws an account's logo. */
export interface ModelLabelAccount extends Pick<
  ProviderInstanceEntry,
  "driverKind" | "displayName" | "accentColor" | "acpRegistryAgentId" | "acpRegistryIconUrl"
> {
  /** Its initials, when the logo alone can't say which account it is. */
  readonly badge?: string | null;
}

export function modelLabelAccount(
  entry: ProviderInstanceEntry,
  entries: ReadonlyArray<ProviderInstanceEntry>,
): ModelLabelAccount {
  return {
    driverKind: entry.driverKind,
    displayName: entry.displayName,
    accentColor: entry.accentColor,
    acpRegistryAgentId: entry.acpRegistryAgentId,
    acpRegistryIconUrl: entry.acpRegistryIconUrl,
    badge: shouldShowInstanceBadge(entry, entries)
      ? resolveProviderInstanceInitials(entry, entries)
      : null,
  };
}

export interface ModelLabelTarget {
  readonly environmentId: EnvironmentId;
  readonly selection: ModelSelection;
  /** The model a provider said it ran, when that can differ from the one selected. */
  readonly reportedModel?: string | null | undefined;
  /** Options the provider said it ran with, for those the selection leaves unset. */
  readonly reportedSelection?: ModelSelection | null | undefined;
  /** A project's own provider config can add models only its folder lists. */
  readonly cwd?: string | null | undefined;
}

interface ModelLabelDetails {
  /** Null when the environment doesn't have the account. */
  readonly account: ModelLabelAccount | null;
  /** Null when no model was selected or reported. */
  readonly name: string | null;
  readonly slug: string | null;
  readonly effort: string | null;
  /** Null for a model the account doesn't list. */
  readonly catalogModel: ServerProviderModel | null;
}

const environmentAccountsAtom = Atom.family((environmentId: EnvironmentId) =>
  Atom.make((get) => {
    const settings = get(serverEnvironment.settingsValueAtom(environmentId));
    const derived = deriveProviderInstanceEntries(
      get(providersIgnoringCheckedAtAtom(environmentId)),
    );
    const entries = settings ? brandProviderInstanceEntries(derived, settings) : derived;
    return new Map(
      entries.map((entry) => [
        entry.instanceId,
        { provider: entry.snapshot, account: modelLabelAccount(entry, entries) },
      ]),
    );
  }).pipe(Atom.withLabel(`web-model-label-accounts:${environmentId}`)),
);

// Shared by every label naming the same model, and equal results keep their identity, so provider
// status pushes don't rerender them.
const modelLabelAtom = Atom.family((target: ModelLabelTarget | null) =>
  Atom.make((get): ModelLabelDetails | null => {
    if (target === null) return null;
    const { selection } = target;
    const known = get(environmentAccountsAtom(target.environmentId)).get(selection.instanceId);
    const provider = known && resolveProvidersForCwd([known.provider], target.cwd)[0];
    const label = resolveModelLabel(provider, target.reportedModel, selection.model);
    return {
      account: known?.account ?? null,
      name: label?.name ?? null,
      slug: label?.slug ?? null,
      catalogModel: label?.catalogModel ?? null,
      effort: formatSubagentEffort({
        modelSlug: label?.slug ?? null,
        modelSelection: selection,
        provider,
        reportedSelection: target.reportedSelection,
      }),
    };
  }).pipe(Atom.withEquality(Equal.equals), Atom.withLabel("web-model-label")),
);

/** How to name a model and its account, by the same rules everywhere. */
export function useModelLabel(target: ModelLabelTarget): ModelLabelDetails;
export function useModelLabel(target: ModelLabelTarget | null): ModelLabelDetails | null;
export function useModelLabel(target: ModelLabelTarget | null): ModelLabelDetails | null {
  return useAtomValue(modelLabelAtom(target));
}
