import { beforeEach, describe, expect, it, vi } from "vitest";
import api from "./client";
import { bookEvent, listEvents, searchEvents } from "./events";

vi.mock("./client", () => ({ default: { get: vi.fn(), post: vi.fn() } }));

describe("events api", () => {
  beforeEach(() => vi.clearAllMocks());

  it("listEvents GETs /events", async () => {
    api.get.mockResolvedValue({ data: [] });
    await listEvents();
    expect(api.get).toHaveBeenCalledWith("/events");
  });

  it("searchEvents omits empty params", async () => {
    api.get.mockResolvedValue({ data: [] });
    await searchEvents({ name: "rock", venue: "", category: null, min_price: "10" });
    expect(api.get).toHaveBeenCalledWith("/events/search", {
      params: { name: "rock", min_price: "10" },
    });
  });

  it("bookEvent posts tickets as a JSON number", async () => {
    api.post.mockResolvedValue({ data: { id: 1 } });
    await bookEvent(5, 3);
    expect(api.post).toHaveBeenCalledWith("/events/5/book", { tickets: 3 });
  });
});
