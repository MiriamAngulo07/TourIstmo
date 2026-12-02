const priceFormatter = new Intl.NumberFormat("es-PA", { style: "currency", currency: "USD" });

export function formatPlanPrice(amount: number | null) {
  if (amount == null) return "Consultar";
  return amount === 0 ? "Gratis" : priceFormatter.format(amount);
}
