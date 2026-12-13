import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AdminPage from "./AdminPage";
import * as eventsApi from "../api/events";

vi.mock("../api/events", () => ({
  listEvents: vi.fn(),
  createEvent: vi.fn(),
  updateEvent: vi.fn(),
  deleteEvent: vi.fn(),
  addSeats: vi.fn(),
}));

const ev = (over = {}) => ({
  id: 1, code: "EVT-1", name: "Rock Night", venue: "Grand Hall",
  category: "concert", starts_at: "2999-01-01T20:00:00Z",
  price: "100.00", seats_available: 10, ...over,
});

const renderPage = () =>
  render(<MemoryRouter><AdminPage /></MemoryRouter>);

describe("AdminPage", () => {
  beforeEach(() => vi.clearAllMocks());

  it("lists events with actions and an Add event button", async () => {
    eventsApi.listEvents.mockResolvedValue([ev()]);
    renderPage();
    expect(await screen.findByText("Rock Night")).toBeInTheDocument();
    expect(screen.getByText("EVT-1")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /add event/i })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /edit/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("button", { name: /delete/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("button", { name: /add seats/i }).length).toBeGreaterThan(0);
  });

  it("delete flow confirms, warns about bookings, and refreshes", async () => {
    eventsApi.listEvents.mockResolvedValue([ev()]);
    eventsApi.deleteEvent.mockResolvedValue({});
    const user = userEvent.setup();
    renderPage();
    await user.click(await screen.findByRole("button", { name: /delete/i }));
    expect(await screen.findByRole("dialog")).toHaveTextContent(/booking/i);
    await user.click(screen.getByRole("button", { name: /confirm/i }));
    expect(eventsApi.deleteEvent).toHaveBeenCalledWith(1);
    expect(eventsApi.listEvents).toHaveBeenCalledTimes(2);
  });

  it("add seats shows the new total and calls addSeats", async () => {
    eventsApi.listEvents.mockResolvedValue([ev({ seats_available: 10 })]);
    eventsApi.addSeats.mockResolvedValue(ev({ seats_available: 15 }));
    const user = userEvent.setup();
    renderPage();
    await user.click(await screen.findByRole("button", { name: /add seats/i }));
    const dialog = await screen.findByRole("dialog");
    const input = within(dialog).getByLabelText(/seats to add/i);
    expect(within(dialog).getByText(/10/)).toBeInTheDocument();
    await user.type(input, "5");
    expect(within(dialog).getByText(/15/)).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: /add seats/i }));
    expect(eventsApi.addSeats).toHaveBeenCalledWith(1, 5);
  });

  it("add seats shows the server error inline", async () => {
    eventsApi.listEvents.mockResolvedValue([ev()]);
    eventsApi.addSeats.mockRejectedValue({
      response: { data: { seats: ["Enter a whole number of seats."] } },
    });
    const user = userEvent.setup();
    renderPage();
    await user.click(await screen.findByRole("button", { name: /add seats/i }));
    const dialog = await screen.findByRole("dialog");
    await user.type(within(dialog).getByLabelText(/seats to add/i), "5");
    await user.click(within(dialog).getByRole("button", { name: /add seats/i }));
    expect(await screen.findByText("Enter a whole number of seats.")).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
});
