import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useSearchParams } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import EventsPage from "./EventsPage";
import * as eventsApi from "../api/events";

vi.mock("../api/events", () => ({
  listEvents: vi.fn(),
  searchEvents: vi.fn(),
  bookEvent: vi.fn(),
}));

const ev = (over = {}) => ({
  id: 1,
  code: "E1",
  name: "Rock Night",
  venue: "Grand Hall",
  category: "concert",
  starts_at: "2999-01-01T20:00:00Z",
  price: "100.00",
  seats_available: 10,
  ...over,
});

const renderPage = (entry = "/") =>
  render(
    <MemoryRouter initialEntries={[entry]}>
      <EventsPage />
    </MemoryRouter>
  );

describe("EventsPage filters", () => {
  beforeEach(() => vi.clearAllMocks());

  it("uses listEvents when no filters are set", async () => {
    eventsApi.listEvents.mockResolvedValue([ev()]);
    renderPage();
    expect(await screen.findByText("Rock Night")).toBeInTheDocument();
    expect(eventsApi.listEvents).toHaveBeenCalled();
    expect(eventsApi.searchEvents).not.toHaveBeenCalled();
  });

  it("uses searchEvents with URL params", async () => {
    eventsApi.searchEvents.mockResolvedValue([ev()]);
    renderPage("/?name=rock&category=concert&min_price=10&date_from=2030-01-01");
    expect(await screen.findByText("Rock Night")).toBeInTheDocument();
    expect(eventsApi.searchEvents).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "rock",
        category: "concert",
        min_price: "10",
        date_from: "2030-01-01",
      })
    );
    expect(eventsApi.listEvents).not.toHaveBeenCalled();
  });

  it("shows the empty state with a Clear button", async () => {
    eventsApi.listEvents.mockResolvedValue([]);
    renderPage();
    expect(await screen.findByText(/no events match/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /clear/i })).toBeInTheDocument();
  });

  it("ignores a stale response", async () => {
    let resolveOld;
    eventsApi.listEvents.mockReturnValue(new Promise((r) => (resolveOld = r)));
    eventsApi.searchEvents.mockResolvedValue([ev({ id: 2, name: "New Event" })]);

    function Harness() {
      const [, setParams] = useSearchParams();
      return (
        <>
          <button onClick={() => setParams({ name: "x" })}>set</button>
          <EventsPage />
        </>
      );
    }
    render(
      <MemoryRouter initialEntries={["/"]}>
        <Harness />
      </MemoryRouter>
    );

    const user = userEvent.setup();
    await user.click(screen.getByText("set"));
    expect(await screen.findByText("New Event")).toBeInTheDocument();

    resolveOld([ev({ id: 1, name: "Old Event" })]);
    await waitFor(() =>
      expect(screen.queryByText("Old Event")).not.toBeInTheDocument()
    );
    expect(screen.getByText("New Event")).toBeInTheDocument();
  });
});
