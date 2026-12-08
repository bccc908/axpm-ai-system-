/** Clean category list for new local submissions and new Drive imports. Historical snapshot rows are not rewritten. */

export const CATEGORY_OTHER = "Other";

/** Short unique list shown on the add form. Order is for ease of picking, not frequency. */
export const CLEAN_CATEGORIES = [
  "airport transfer",
  "car rental",
  "flight",
  "train",
  "grab",
  "滴滴",
  "hotel",
  "food",
  "drink",
  "eSIM / SIM",
  "apex card",
  "message",
  "wechatpay",
  "微信钱包",
  "手信",
  "易拉宝",
  CATEGORY_OTHER,
] as const;

export type CleanCategory = (typeof CLEAN_CATEGORIES)[number];

const EXACT_ALIASES: Record<string, CleanCategory> = {
  "airport transfer": "airport transfer",
  "car rental": "car rental",
  flight: "flight",
  "flight ticket": "flight",
  fllight: "flight",
  fllght: "flight",
  train: "train",
  grab: "grab",
  "grab-titi": "grab",
  "grab titi": "grab",
  hotel: "hotel",
  hoetl: "hotel",
  food: "food",
  drink: "drink",
  drinkl: "drink",
  esim: "eSIM / SIM",
  "e-sim": "eSIM / SIM",
  "e sim": "eSIM / SIM",
  sim: "eSIM / SIM",
  "esim / sim": "eSIM / SIM",
  "apex card": "apex card",
  message: "message",
  wechatpay: "wechatpay",
  "wechat pay": "wechatpay",
  微信钱包: "微信钱包",
  手信: "手信",
  易拉宝: "易拉宝",
  滴滴: "滴滴",
  other: "Other",
  其他: "Other",
};

function key(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

/**
 * Map a raw category to the cleaned list when the match is obvious.
 * Unclear values are returned unchanged — they are not guessed or invented.
 * Historical snapshot rows should not be passed through this for rewrite.
 */
export function normalizeNewCategory(raw: string | null | undefined): string | null {
  if (raw == null) return null;
  const text = raw.trim().replace(/\s+/g, " ");
  if (!text) return null;
  const alias = EXACT_ALIASES[key(text)];
  if (alias) return alias;
  if (/^hotel\b/i.test(text) || key(text) === "hoetl") return "hotel";
  return text;
}

export function isCleanCategory(value: string): value is CleanCategory {
  return (CLEAN_CATEGORIES as readonly string[]).includes(value);
}
