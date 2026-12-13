import api from "./client";

export const listEvents = () => api.get("/events").then((r) => r.data);

export const searchEvents = (params = {}) => {
  const clean = Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== "" && v != null)
  );
  return api.get("/events/search", { params: clean }).then((r) => r.data);
};

export const bookEvent = (id, tickets) =>
  api.post(`/events/${id}/book`, { tickets }).then((r) => r.data);
