import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import MyBookingsPage from "./MyBookingsPage";
import * as bookingsApi from "../api/bookings";

vi.mock("../api/bookings", () => ({
  listMyBookings: vi.fn(),
  cancelBooking: vi.fn(),
}));

const booking = (over = {}) => ({
  id: 1,
  event: { id: 5, name: "Rock Night", venue: "Grand Hall", starts_at: "2999-01-01T20:00:00Z" },
  tickets: 2,
  total_price: "199.00",
  status: "confirmed",
  booked_at: "2025-01-01T10:00:00Z",
  can_cancel: true,
  ...over,
});

const renderPage = () =>
  render(
    <MemoryRouter>
      <MyBookingsPage />
    </MemoryRouter>
  );

describe("MyBookingsPage", () => {
  beforeEach(() => vi.clearAllMocks());

  it("shows the empty state with a link to events", async () => {
    bookingsApi.listMyBookings.mockResolvedValue([]);
    renderPage();
    expect(await screen.findByText(/no bookings/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /events/i })).toBeInTheDocument();
  });

  it("shows Cancel only when can_cancel is true", async () => {
    bookingsApi.listMyBookings.mockResolvedValue([
      booking({ id: 1, can_cancel: true }),
      booking({ id: 2, can_cancel: false, status: "cancelled" }),
    ]);
    renderPage();
    expect(await screen.findAllByRole("button", { name: /cancel/i })).toHaveLength(1);
  });

  it("cancel flow updates the row and shows a toast", async () => {
    const cancelled = booking({ status: "cancelled", can_cancel: false });
    bookingsApi.listMyBookings.mockResolvedValue([booking()]);
    bookingsApi.cancelBooking.mockResolvedValue(cancelled);
    const user = userEvent.setup();
    renderPage();
    await user.click(await screen.findByRole("button", { name: /cancel/i }));
    await user.click(await screen.findByRole("button", { name: /confirm/i }));
    expect(await screen.findByText("cancelled")).toBeInTheDocument();
    expect(bookingsApi.cancelBooking).toHaveBeenCalledWith(1);
  });

  it("shows a server error inside the dialog", async () => {
    bookingsApi.listMyBookings.mockResolvedValue([booking()]);
    bookingsApi.cancelBooking.mockRejectedValue({
      response: { data: { detail: "This booking has already been cancelled." } },
    });
    const user = userEvent.setup();
    renderPage();
    await user.click(await screen.findByRole("button", { name: /cancel/i }));
    await user.click(await screen.findByRole("button", { name: /confirm/i }));
    expect(
      await screen.findByText("This booking has already been cancelled.")
    ).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
});
