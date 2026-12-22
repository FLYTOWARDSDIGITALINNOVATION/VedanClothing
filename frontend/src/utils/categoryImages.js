import API_BASE_URL from "../api";
import tshirt1 from "../assets/tshirt1.png";
import tshirt2 from "../assets/tshirt2.png";
import tshirt3 from "../assets/tshirt3.png";
import tshirt4 from "../assets/tshirt4.png";
import fashionImg from "../assets/hero_fashion_white-removebg-preview.png";
import mensImg from "../assets/hero_mens_white-removebg-preview.png";
import kidsImg from "../assets/hero_kids_white-removebg-preview.png";
import watchImg from "../assets/hero_watch_white-removebg-preview.png";

export const resolveCategoryImageUrl = (imagePath = "") => {
  const trimmed = String(imagePath || "").trim();
  if (!trimmed) return "";
  if (/^(https?:|data:|blob:)/i.test(trimmed)) return trimmed;
  if (trimmed.startsWith("/uploads/")) return `${API_BASE_URL}${trimmed}`;
  return trimmed;
};

export const getCategoryFallbackImage = (catName = "") => {
  const name = catName.toLowerCase().trim();
  if (name.includes("polo")) return tshirt3;
  if (name.includes("oversized")) return tshirt2;
  if (name.includes("round") || name.includes("neck")) return tshirt1;
  if (name.includes("tshirt") || name.includes("t-shirt") || name.includes("shirt")) return tshirt4;
  if (name.includes("women") || name.includes("dress") || name.includes("ethnic")) return "/assets/floral-dress.png";
  if (name.includes("men")) return mensImg;
  if (name.includes("kid") || name.includes("boy") || name.includes("girl")) return kidsImg;
  if (name.includes("shoe") || name.includes("foot") || name.includes("sneaker")) return "/assets/running-sneakers.png";
  if (name.includes("watch")) return watchImg;
  if (name.includes("bag") || name.includes("access") || name.includes("sunglass")) return "/assets/leather-bag.png";
  if (name.includes("hoodie") || name.includes("winter") || name.includes("jacket")) return "/assets/urban-hoodie.png";
  if (name.includes("fashion")) return fashionImg;
  return tshirt1;
};

export const getCategoryDisplayImage = (category) => {
  const uploaded = resolveCategoryImageUrl(category?.image);
  return uploaded || getCategoryFallbackImage(category?.name || "");
};
