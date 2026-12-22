const normalize = (value) => value.trim().toLowerCase();

export const parseOptionList = (value) => {
  const seen = new Set();
  return value
    .split(",")
    .map((option) => option.trim())
    .filter((option) => {
      const key = normalize(option);
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
};

export const buildVariantMatrix = (sizeText, colorText, existingVariants = []) => {
  const sizes = parseOptionList(sizeText);
  const colors = parseOptionList(colorText);
  if (!sizes.length && !colors.length) return [];

  const previous = new Map(existingVariants.map((variant) => [
    JSON.stringify([normalize(variant.size || ""), normalize(variant.color || "")]),
    variant,
  ]));
  const sizeOptions = sizes.length ? sizes : [""];
  const colorOptions = colors.length ? colors : [""];

  return sizeOptions.flatMap((size) =>
    colorOptions.map((color) => {
      const existing = previous.get(
        JSON.stringify([normalize(size), normalize(color)])
      );
      return {
        size,
        color,
        stock: existing?.stock ?? "0",
        image: existing?.image || "",
      };
    })
  );
};

export const listVariantOptions = (variants, field) => [
  ...new Map(
    variants
      .map((variant) => variant[field] || "")
      .filter(Boolean)
      .map((value) => [normalize(value), value])
  ).values(),
];
