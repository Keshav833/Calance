const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
});

export const formatPrice = (price) =>
  Number(price) === 0 ? "Free" : inr.format(Number(price));

export const formatDateTime = (iso) =>
  new Date(iso).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });

export const seatLabel = (n) =>
  n === 0 ? "Sold out" : n <= 5 ? `Only ${n} left` : `${n} seats left`;

export const hasStarted = (iso) => new Date(iso).getTime() <= Date.now();

export const CATEGORY_STYLES = {
  concert: "bg-category-concert text-on-category-concert",
  conference: "bg-category-conference text-on-category-conference",
  sports: "bg-category-sports text-on-category-sports",
  theatre: "bg-category-theatre text-on-category-theatre",
};
