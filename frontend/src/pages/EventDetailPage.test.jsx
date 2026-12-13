import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import EventDetailPage from "./EventDetailPage";
import * as eventsApi from "../api/events";

vi.mock("../api/events", () => ({
  listEvents: vi.fn(),
  bookEvent: vi.fn(),
}));

const ev = {
  id: 7,
  code: "EVT-204",
  name: "Ryuichi Sakamoto Tribute",
  venue: "Walt Disney Concert Hall",
  category: "concert",
  starts_at: "2999-01-01T20:00:00Z",
  price: "100.00",
  seats_available: 12,
};

const renderPage = (id = "7") =>
  render(
    <MemoryRouter initialEntries={[`/events/${id}`]}>
      <Routes>
        <Route path="/events/:id" element={<EventDetailPage />} />
      </Routes>
    </MemoryRouter>
  );

describe("EventDetailPage", () => {
  beforeEach(() => vi.clearAllMocks());

  it("renders the event details", async () => {
    eventsApi.listEvents.mockResolvedValue([ev]);
    renderPage();
    expect(
      await screen.findByRole("heading", { name: /Ryuichi Sakamoto Tribute/ })
    ).toBeInTheDocument();
    expect(screen.getByText("Walt Disney Concert Hall")).toBeInTheDocument();
    expect(screen.getByText("EVT-204")).toBeInTheDocument();
    expect(screen.getByText("concert", { exact: false })).toBeInTheDocument();
    expect(screen.getByText(/12 seats left/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /back to events/i })).toHaveAttribute(
      "href",
      "/"
    );
  });

  it("shows a not-found message for an unknown event", async () => {
    eventsApi.listEvents.mockResolvedValue([ev]);
    renderPage("999");
    expect(await screen.findByText(/not found/i)).toBeInTheDocument();
  });

  it("books tickets and shows the confirmed state", async () => {
    eventsApi.listEvents.mockResolvedValue([ev]);
    eventsApi.bookEvent.mockResolvedValue({
      id: 42,
      tickets: 2,
      total_price: "200.00",
      status: "confirmed",
    });
    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole("button", { name: /increase/i }));
    await user.click(screen.getByRole("button", { name: /confirm booking/i }));

    expect(eventsApi.bookEvent).toHaveBeenCalledWith(7, 2);
    expect(await screen.findByText(/booking confirmed/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /view in my bookings/i })).toHaveAttribute(
      "href",
      "/bookings"
    );
  });
});
