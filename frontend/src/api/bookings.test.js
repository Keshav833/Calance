import { beforeEach, describe, expect, it, vi } from "vitest";
import api from "./client";
import { cancelBooking, listMyBookings } from "./bookings";

vi.mock("./client", () => ({ default: { get: vi.fn(), post: vi.fn() } }));

describe("bookings api", () => {
  beforeEach(() => vi.clearAllMocks());

  it("listMyBookings GETs /bookings/me", async () => {
    api.get.mockResolvedValue({ data: [] });
    await listMyBookings();
    expect(api.get).toHaveBeenCalledWith("/bookings/me");
  });

  it("cancelBooking POSTs to the cancel route", async () => {
    api.post.mockResolvedValue({ data: { id: 3 } });
    await cancelBooking(3);
    expect(api.post).toHaveBeenCalledWith("/bookings/3/cancel");
  });
});
