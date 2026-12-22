export const getItemUnitPrice = (item) =>
  Number(item.unitPrice ?? item.price ?? 0);

export const getCartSubtotal = (cart) =>
  cart.reduce(
    (total, item) => total + getItemUnitPrice(item) * Number(item.qty || 0),
    0
  );

export const getCartTax = (cart) =>
  cart.reduce(
    (total, item) =>
      total +
      getItemUnitPrice(item) *
        Number(item.qty || 0) *
        (Number(item.taxPercentage || 0) / 100),
    0
  );
