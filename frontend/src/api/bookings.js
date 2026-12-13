import api from "./client";

export const listMyBookings = () => api.get("/bookings/me").then((r) => r.data);

export const cancelBooking = (id) =>
  api.post(`/bookings/${id}/cancel`).then((r) => r.data);
