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

export const createEvent = (data) => api.post("/events", data).then((r) => r.data);

export const updateEvent = (id, data) =>
  api.put(`/events/${id}`, data).then((r) => r.data);

export const deleteEvent = (id) => api.delete(`/events/${id}`);

export const addSeats = (id, seats) =>
  api.post(`/events/${id}/add-seats`, { seats }).then((r) => r.data);
