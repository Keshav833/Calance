import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import BookingModal from "./BookingModal";
import { bookEvent } from "../api/events";

vi.mock("../api/events", () => ({ bookEvent: vi.fn() }));

const event = {
  id: 1,
  name: "Rock Night",
  price: "100.00",
  seats_available: 10,
  starts_at: "2999-01-01T20:00:00Z",
};

const renderModal = (over = {}) =>
  render(
    <BookingModal event={event} onClose={vi.fn()} onBooked={vi.fn()} {...over} />
  );

describe("BookingModal", () => {
  beforeEach(() => vi.clearAllMocks());

  it("keeps the stepper within bounds and updates the total", () => {
    renderModal();
    const qty = screen.getByLabelText(/tickets/i);
    fireEvent.change(qty, { target: { value: "2" } });
    expect(qty).toHaveValue(2);
    expect(screen.getByText(/200\.00/)).toBeInTheDocument();
    fireEvent.change(qty, { target: { value: "99" } });
    expect(qty).toHaveValue(10);
    fireEvent.change(qty, { target: { value: "0" } });
    expect(qty).toHaveValue(1);
  });

  it("shows a server error and stays open", async () => {
    bookEvent.mockRejectedValue({
      response: { data: { detail: "Not enough seats available." } },
    });
    renderModal();
    fireEvent.click(screen.getByRole("button", { name: /confirm/i }));
    expect(
      await screen.findByText("Not enough seats available.")
    ).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("calls onBooked and onClose on success", async () => {
    bookEvent.mockResolvedValue({ id: 9, tickets: 1, total_price: "100.00" });
    const onBooked = vi.fn();
    const onClose = vi.fn();
    renderModal({ onBooked, onClose });
    fireEvent.click(screen.getByRole("button", { name: /confirm/i }));
    await vi.waitFor(() => expect(onBooked).toHaveBeenCalled());
    expect(onClose).toHaveBeenCalled();
  });
});
