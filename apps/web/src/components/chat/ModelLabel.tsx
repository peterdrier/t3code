import { useAtomValue } from "@effect/atom-react";
import type { ModelLabelAccount, ModelLabelTarget } from "@t3tools/client-runtime/model-label";
import * as Atom from "effect/reactivity/Atom";
import { useGT } from "gt-react";

import { cn } from "~/lib/utils";
import { serverEnvironment } from "~/state/server";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";
import { ProviderInstanceIcon, providerTextColor } from "./ProviderInstanceIcon";
import { TraitsSpeedIcon } from "./TraitsSpeed";

const NO_LABEL = Atom.make(null);

/** A label's parts, for a caller that lays them out itself or may have nothing to name. */
export function useModelLabel(target: ModelLabelTarget | null | undefined) {
  return useAtomValue(target ? serverEnvironment.modelLabelAtom(target) : NO_LABEL);
}

/** The logo beside a model's name, with the account's initials when the logo alone can't tell. */
export function ModelLabelLogo({
  account,
  size = "default",
  className,
  indicatorBackground = "var(--card)",
}: {
  account: ModelLabelAccount;
  size?: "default" | "compact";
  className?: string | undefined;
  indicatorBackground?: string | undefined;
}) {
  return (
    <ProviderInstanceIcon
      {...account}
      size="compact"
      // A control's -mx-0.5 on SVGs would let the badge cover more of the logo.
      iconClassName={cn("mx-0!", size === "default" && "size-4", className)}
      {...(size === "default" ? { className: "h-4" } : {})}
      indicatorBackground={indicatorBackground}
    />
  );
}

/** Which model something runs on, looked up by its environment and selection. */
export function ModelLabel({
  mode = "control",
  showEffort = false,
  ...target
}: ModelLabelTarget & {
  /** "control" looks like the composer's, "card" names the account, "inline" wraps in a sentence. */
  mode?: "control" | "card" | "inline";
  showEffort?: boolean;
}) {
  const gt = useGT();
  const { account, name, effort, speed } = useAtomValue(serverEnvironment.modelLabelAtom(target));
  const label = name ?? account.displayName;
  if (mode === "card") {
    return (
      <span className="inline-flex min-w-0 items-center gap-2">
        <ProviderInstanceIcon
          {...account}
          showBadge={account.showBadge && account.accentColor !== undefined}
          badgeContent="none"
          badgeClassName="h-2 min-w-2 px-0"
          iconClassName="size-3 shrink-0 opacity-60"
        />
        <span className="min-w-0 truncate text-foreground/75">
          <bdi>{name ?? gt`Not reported`}</bdi>
          {account.showBadge ? (
            <>
              {" · "}
              <bdi>{account.displayName}</bdi>
            </>
          ) : null}
        </span>
        {showEffort && (effort || speed) ? (
          <span className="-ms-1 inline-flex shrink-0 items-center gap-1 text-foreground/75">
            {effort ? " · " : null}
            {speed ? (
              <TraitsSpeedIcon provider={account.driverKind} speedIcon={speed} size="xs" />
            ) : null}
            {effort}
          </span>
        ) : null}
      </span>
    );
  }
  if (mode === "inline") {
    const color = providerTextColor(account.driverKind);
    return (
      <SharedTooltipTrigger
        render={
          <span
            tabIndex={0}
            className="inline-flex min-w-0 items-center gap-1.5 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          >
            <ModelLabelLogo
              account={account}
              size="compact"
              indicatorBackground="var(--background)"
            />
            <span
              className={cn("min-w-0 wrap-anywhere font-medium", color.className)}
              style={color.style}
            >
              {label}
            </span>
          </span>
        }
        label={
          <>
            {account.displayName} · {label}
          </>
        }
      />
    );
  }
  return (
    <span className="inline-flex min-w-0 items-center gap-2">
      <ModelLabelLogo account={account} />
      <span className="min-w-0 truncate font-medium text-foreground">{label}</span>
      {showEffort && effort ? (
        <span className="shrink-0 text-muted-foreground">{effort}</span>
      ) : null}
    </span>
  );
}
