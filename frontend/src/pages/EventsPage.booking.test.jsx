import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import EventsPage from "./EventsPage";
import * as eventsApi from "../api/events";

vi.mock("../api/events", () => ({
  listEvents: vi.fn(),
  searchEvents: vi.fn(),
  bookEvent: vi.fn(),
}));

const ev = {
  id: 1,
  code: "E1",
  name: "Rock Night",
  venue: "Hall",
  category: "concert",
  starts_at: "2999-01-01T20:00:00Z",
  price: "100.00",
  seats_available: 10,
};

describe("EventsPage booking", () => {
  beforeEach(() => vi.clearAllMocks());

  it("updates the seat count after a successful booking", async () => {
    eventsApi.listEvents.mockResolvedValue([ev]);
    eventsApi.bookEvent.mockResolvedValue({
      id: 9,
      tickets: 1,
      total_price: "100.00",
      status: "confirmed",
    });
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <EventsPage />
      </MemoryRouter>
    );
    await user.click(await screen.findByRole("button", { name: /book/i }));
    await user.click(await screen.findByRole("button", { name: /confirm/i }));
    expect(await screen.findByText(/9 seats left/)).toBeInTheDocument();
    expect(eventsApi.bookEvent).toHaveBeenCalledWith(1, 1);
  });
});
