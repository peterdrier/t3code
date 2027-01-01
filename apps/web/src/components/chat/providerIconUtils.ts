export {
  getDisplayModelName,
  getTriggerDisplayModelName,
} from "@t3tools/client-runtime/model-label";

export type ModelEsque = {
  slug: string;
  name: string;
  shortName?: string | undefined;
  subProvider?: string | undefined;
  aliases?: ReadonlyArray<string> | undefined;
  isDefault?: boolean | undefined;
  badge?: "new" | undefined;
  isLegacy?: boolean | undefined;
  notice?: string | undefined;
  isUnavailable?: boolean | undefined;
  isHidden?: boolean | undefined;
};
