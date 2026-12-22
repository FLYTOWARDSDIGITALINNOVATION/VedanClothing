import {
  Baby,
  Flame,
  Footprints,
  Package,
  Shirt,
  ShoppingBag,
  Sparkles,
  Tags,
  Trophy,
  Watch,
} from "lucide-react";

export const getCategoryMeta = (catName = "") => {
  const normalized = catName.toLowerCase().trim();
  if (normalized.includes("women")) return { Icon: Sparkles, tone: "women" };
  if (normalized.includes("men")) return { Icon: Shirt, tone: "men" };
  if (normalized.includes("kid")) return { Icon: Baby, tone: "kids" };
  if (normalized.includes("toy")) return { Icon: Package, tone: "toys" };
  if (normalized.includes("shoe") || normalized.includes("foot")) return { Icon: Footprints, tone: "shoes" };
  if (normalized.includes("watch")) return { Icon: Watch, tone: "watch" };
  if (normalized.includes("sport")) return { Icon: Trophy, tone: "sport" };
  if (normalized.includes("sale")) return { Icon: Flame, tone: "sale" };
  if (normalized.includes("bag") || normalized.includes("access")) return { Icon: ShoppingBag, tone: "bag" };
  if (
    normalized.includes("polo") ||
    normalized.includes("tshirt") ||
    normalized.includes("t-shirt") ||
    normalized.includes("shirt") ||
    normalized.includes("neck")
  ) {
    return { Icon: Shirt, tone: "tshirt" };
  }
  return { Icon: Tags, tone: "default" };
};
