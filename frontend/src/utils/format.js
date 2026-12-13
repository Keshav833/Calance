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
  concert: "bg-pink-100 text-pink-700",
  conference: "bg-blue-100 text-blue-700",
  sports: "bg-green-100 text-green-700",
  theatre: "bg-purple-100 text-purple-700",
};
