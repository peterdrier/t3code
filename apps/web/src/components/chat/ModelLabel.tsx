import type { ComponentProps, ReactNode } from "react";

import { cn } from "~/lib/utils";
import { useModelLabel, type ModelLabelAccount, type ModelLabelTarget } from "~/state/modelLabel";
import { ProviderInstanceIcon } from "./ProviderInstanceIcon";

type ModelLabelViewProps = ComponentProps<"span"> & {
  /** "badge" puts the account's initials on the logo; "card" fades the logo and names the account. */
  mode?: "badge" | "card";
  /** The badge logo: 16px, or 14px when compact. */
  size?: "default" | "compact";
  account: ModelLabelAccount | null;
  /** Replaces the provider's logo. */
  logo?: ReactNode;
  logoClassName?: string | undefined;
  indicatorBackground?: string;
  /** Plain text takes the label's style, as the model does; an element keeps its own. */
  effort?: ReactNode;
};

/**
 * Which model something runs on, by its environment and selection. Shows nothing when the
 * environment doesn't have the account.
 */
export function ModelLabel({
  environmentId,
  selection,
  cwd,
  ...view
}: Pick<ModelLabelTarget, "environmentId" | "selection" | "cwd"> &
  Omit<ModelLabelViewProps, "account" | "children" | "effort">) {
  const { account, name } = useModelLabel({ environmentId, selection, cwd });
  if (account === null || name === null) return null;
  return (
    <ModelLabelView account={account} {...view}>
      {name}
    </ModelLabelView>
  );
}

/** The provider's logo, the model, then its effort, for callers that already have them. */
export function ModelLabelView({
  mode = "badge",
  size = "default",
  account,
  logo,
  logoClassName,
  indicatorBackground,
  effort,
  className,
  children,
  ...props
}: ModelLabelViewProps) {
  const card = mode === "card";
  const badge = account?.badge ?? null;
  return (
    <span
      className={cn("inline-flex min-w-0 items-center", card ? "gap-2" : "gap-1.5", className)}
      {...props}
    >
      {logo ??
        (account ? (
          <ProviderInstanceIcon
            driverKind={account.driverKind}
            displayName={account.displayName}
            accentColor={account.accentColor}
            acpRegistryAgentId={account.acpRegistryAgentId}
            acpRegistryIconUrl={account.acpRegistryIconUrl}
            {...(indicatorBackground ? { indicatorBackground } : {})}
            {...(card
              ? {
                  showBadge: badge !== null && account.accentColor !== undefined,
                  badgeContent: "none",
                  badgeClassName: "h-2 min-w-2 px-0",
                  iconClassName: cn("size-3 shrink-0 opacity-60", logoClassName),
                }
              : {
                  showBadge: badge !== null,
                  badgeText: badge ?? undefined,
                  size: "compact",
                  // A control's -mx-0.5 on SVGs would let the badge cover more of the logo.
                  iconClassName: cn("mx-0!", size === "default" && "size-4", logoClassName),
                  ...(size === "default" ? { className: "h-4" } : {}),
                })}
          />
        ) : null)}
      {card ? (
        <span className="min-w-0 truncate text-foreground/75">
          <bdi>{children}</bdi>
          {account && badge !== null ? (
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
