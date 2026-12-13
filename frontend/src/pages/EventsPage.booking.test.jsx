import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import EventsPage from "./EventsPage";
import * as eventsApi from "../api/events";

const navigate = vi.fn();

vi.mock("react-router-dom", async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, useNavigate: () => navigate };
});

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
  beforeEach(() => {
    vi.clearAllMocks();
    eventsApi.listEvents.mockResolvedValue([ev]);
  });

  it("navigates to the event detail page when Book Tickets is clicked", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <EventsPage />
      </MemoryRouter>
    );
    await user.click(await screen.findByRole("button", { name: /book tickets/i }));
    expect(navigate).toHaveBeenCalledWith("/events/1");
  });
});
