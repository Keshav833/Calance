import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import EventCard from "./EventCard";

const base = {
  id: 1,
  code: "E1",
  name: "Rock Night",
  venue: "Grand Hall",
  category: "concert",
  starts_at: "2999-01-01T20:00:00Z",
  price: "499.50",
  seats_available: 10,
};

const renderCard = (over = {}) =>
  render(<EventCard event={{ ...base, ...over }} onBook={vi.fn()} />);

describe("EventCard", () => {
  it("shows a normal event with an enabled book button", () => {
    renderCard();
    expect(screen.getByText("Rock Night")).toBeInTheDocument();
    expect(screen.getByText("Grand Hall")).toBeInTheDocument();
    expect(screen.getByText(/10 seats left/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /book/i })).toBeEnabled();
    expect(screen.getByText(/499\.50/)).toBeInTheDocument();
  });

  it("shows Sold out and disables booking when no seats", () => {
    renderCard({ seats_available: 0 });
    expect(screen.getAllByText("Sold out").length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: /book/i })).toBeDisabled();
  });

  it("disables booking for an already-started event", () => {
    renderCard({ starts_at: "2000-01-01T00:00:00Z" });
    expect(screen.getByRole("button", { name: /book/i })).toBeDisabled();
  });

  it("shows Only N left when seats are 5 or fewer", () => {
    renderCard({ seats_available: 4 });
    expect(screen.getByText("Only 4 left")).toBeInTheDocument();
    renderCard({ seats_available: 5 });
    expect(screen.getAllByText("Only 5 left").length).toBeGreaterThan(0);
  });
});
