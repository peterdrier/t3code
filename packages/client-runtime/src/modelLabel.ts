import type { ProviderDriverKind } from "@t3tools/contracts/providerInstance";
import type { ServerProvider, ServerProviderModel } from "@t3tools/contracts/server";
import { formatModelSlugName, resolveSelectableModel } from "@t3tools/shared/model";

import { resolveModelShortName } from "./providerClients.ts";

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

/**
 * What to call a model anywhere it is named, or null when none is. Providers report dated IDs and
 * aliases, so this looks them up in the catalog before falling back to the ID itself, tidied.
 */
export function resolveModelLabel(
  provider: Pick<ServerProvider, "driver" | "models"> | null | undefined,
  model: string | null | undefined,
  // A reported ID outside the catalog (e.g. one encoding the effort) can still have a catalog selection.
  selectedModel?: string | null | undefined,
): {
  readonly name: string;
  readonly slug: string;
  readonly catalogModel: ServerProviderModel | undefined;
} | null {
  const requested = model?.trim() || selectedModel?.trim();
  if (!requested) return null;
  const slug = provider
    ? (resolveSelectableModel(provider.driver, requested, provider.models) ??
      resolveSelectableModel(provider.driver, selectedModel, provider.models))
    : null;
  const catalogModel = provider?.models.find((candidate) => candidate.slug === slug);
  return catalogModel
    ? {
        name: getTriggerDisplayModelName(catalogModel, provider?.driver),
        slug: catalogModel.slug,
        catalogModel,
      }
    : { name: formatModelSlugName(requested), slug: requested, catalogModel: undefined };
}
