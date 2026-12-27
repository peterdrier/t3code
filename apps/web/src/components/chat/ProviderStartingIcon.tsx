import { useAtomValue } from "@effect/atom-react";
import type { EnvironmentId } from "@t3tools/contracts/baseSchemas";
import type { ProviderDriverKind, ProviderInstanceId } from "@t3tools/contracts/providerInstance";

import { serverEnvironment } from "~/state/server";
import { ProviderInstanceIcon } from "./ProviderInstanceIcon";

/** The logo of the provider a run is waiting on, shown in place of the thinking icon. */
export function ProviderStartingIcon(props: {
  readonly environmentId: EnvironmentId | null;
  readonly instanceId: ProviderInstanceId;
  readonly driver: ProviderDriverKind;
}) {
  const { environmentId, instanceId, driver } = props;
  const { account } = useAtomValue(
    serverEnvironment.modelLabelAtom({ environmentId, selection: { instanceId }, driver }),
  );
  return (
    <ProviderInstanceIcon
      {...account}
      showBadge={false}
      className="z-auto"
      iconClassName="size-4"
    />
  );
}
