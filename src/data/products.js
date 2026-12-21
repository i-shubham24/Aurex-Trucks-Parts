/* Currency formatting. The catalogue itself lives in the API. */
export const formatAUD = (n) => {
  const amount = Number(n);
  if (n === null || n === undefined || n === "" || !Number.isFinite(amount) || amount <= 0) return "Enquire Price";
  return new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD", minimumFractionDigits: 2 })
    .format(amount)
    .replace("$", "A$");
};
