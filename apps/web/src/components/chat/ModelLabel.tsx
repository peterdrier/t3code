import {
  resolveProviderInstanceInitials,
  shouldShowInstanceBadge,
} from "@t3tools/client-runtime/state/provider-instance-display";
import type { ComponentProps, ReactNode } from "react";

import { cn } from "~/lib/utils";
import type { ProviderInstanceEntry } from "../../providerInstances";
import { ProviderInstanceIcon } from "./ProviderInstanceIcon";

type ModelLabelProvider = Pick<
  ProviderInstanceEntry,
  "driverKind" | "displayName" | "accentColor" | "acpRegistryAgentId" | "acpRegistryIconUrl"
> &
  Partial<Pick<ProviderInstanceEntry, "instanceId">>;

type ModelLabelAccount = ModelLabelProvider & Pick<ProviderInstanceEntry, "instanceId" | "enabled">;

/** Which model something runs on: the provider's logo, the model, then its effort. */
export function ModelLabel({
  mode = "badge",
  size = "default",
  provider,
  accounts,
  logo,
  logoClassName,
  indicatorBackground,
  effort,
  className,
  children,
  ...props
}: ComponentProps<"span"> & {
  /** "badge" puts the account's initials on the logo; "card" fades the logo and names the account. */
  mode?: "badge" | "card";
  /** The badge logo: 16px, or 14px when compact. */
  size?: "default" | "compact";
  provider: ModelLabelProvider | null;
  /** Every account it could be; the label says which one when the logo alone can't. */
  accounts?: ReadonlyArray<ModelLabelAccount>;
  /** Replaces the provider's logo. */
  logo?: ReactNode;
  logoClassName?: string | undefined;
  indicatorBackground?: string;
  /** Plain text takes the label's style, as the model does; an element keeps its own. */
  effort?: ReactNode;
}) {
  const card = mode === "card";
  const known = accounts?.find((candidate) => candidate.instanceId === provider?.instanceId);
  const account = known && accounts && shouldShowInstanceBadge(known, accounts) ? known : null;
  return (
    <span
      className={cn("inline-flex min-w-0 items-center", card ? "gap-2" : "gap-1.5", className)}
      {...props}
    >
      {logo ??
        (provider ? (
          <ProviderInstanceIcon
            driverKind={provider.driverKind}
            displayName={provider.displayName}
            accentColor={provider.accentColor}
            acpRegistryAgentId={provider.acpRegistryAgentId}
            acpRegistryIconUrl={provider.acpRegistryIconUrl}
            {...(indicatorBackground ? { indicatorBackground } : {})}
            {...(card
              ? {
                  showBadge: account?.accentColor !== undefined,
                  badgeContent: "none",
                  badgeClassName: "h-2 min-w-2 px-0",
                  iconClassName: cn("size-3 shrink-0 opacity-60", logoClassName),
                }
              : {
                  showBadge: account !== null,
                  badgeText:
                    account && accounts
                      ? resolveProviderInstanceInitials(account, accounts)
                      : undefined,
                  size: "compact",
                  // A control's -mx-0.5 on SVGs would let the badge cover more of the logo.
                  iconClassName: cn("mx-0!", size === "default" && "size-4", logoClassName),
                  ...(size === "default" ? { className: "h-4" } : {}),
                })}
          />
        ) : null)}
      {card ? (
        <span className="min-w-0 truncate text-foreground/75">
          {children}
          {account ? (
            <>
              {" · "}
              <bdi>{account.displayName}</bdi>
            </>
          ) : null}
        </span>
      ) : typeof children === "string" ? (
        <span className="min-w-0 truncate font-medium text-foreground">{children}</span>
      ) : (
        children
      )}
      {typeof effort === "string" ? (
        <span className="shrink-0 text-muted-foreground">{effort}</span>
      ) : (
        effort
      )}
    </span>
  );
}
