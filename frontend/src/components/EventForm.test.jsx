import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import EventForm from "./EventForm";
import { createEvent, updateEvent } from "../api/events";

vi.mock("../api/events", () => ({
  createEvent: vi.fn(),
  updateEvent: vi.fn(),
}));

const fillValid = async (user) => {
  await user.type(screen.getByLabelText(/code/i), "EVT-1");
  await user.type(screen.getByLabelText(/name/i), "Rock Night");
  await user.type(screen.getByLabelText(/venue/i), "Grand Hall");
  await user.selectOptions(screen.getByLabelText(/category/i), "concert");
  fireEvent.change(screen.getByLabelText(/date & time|starts/i), {
    target: { value: "2030-01-01T20:00" },
  });
  await user.type(screen.getByLabelText(/price/i), "499.50");
  await user.type(screen.getByLabelText(/seats/i), "100");
};

const renderForm = (props = {}) =>
  render(<EventForm onClose={vi.fn()} onSaved={vi.fn()} {...props} />);

describe("EventForm", () => {
  beforeEach(() => vi.clearAllMocks());

  it("shows client validation errors and does not submit", async () => {
    const user = userEvent.setup();
    renderForm();
    await user.click(screen.getByRole("button", { name: /save|create|update/i }));
    expect(createEvent).not.toHaveBeenCalled();
    expect(screen.getAllByText(/required/i).length).toBeGreaterThan(0);
  });

  it("keeps input focus while typing", async () => {
    const user = userEvent.setup();
    renderForm();
    const name = screen.getByLabelText(/name/i);
    await user.type(name, "Rock Night");
    expect(name).toHaveValue("Rock Night");
    expect(name).toHaveFocus();
  });

  it("shows the duplicate code error under the code field", async () => {
    createEvent.mockRejectedValue({
      response: { data: { code: ["An event with this code already exists."] } },
    });
    const user = userEvent.setup();
    renderForm();
    await fillValid(user);
    await user.click(screen.getByRole("button", { name: /save|create|update/i }));
    expect(
      await screen.findByText("An event with this code already exists.")
    ).toBeInTheDocument();
  });

  it("submits all fields as JSON for edit (full update)", async () => {
    updateEvent.mockResolvedValue({ id: 1 });
    const event = {
      id: 1, code: "EVT-1", name: "Old", venue: "Hall", category: "concert",
      starts_at: "2030-01-01T20:00:00Z", price: "100.00", seats_available: 50,
    };
    const user = userEvent.setup();
    renderForm({ event });
    await user.click(screen.getByRole("button", { name: /save|create|update/i }));
    await vi.waitFor(() => expect(updateEvent).toHaveBeenCalled());
    const [id, payload] = updateEvent.mock.calls[0];
    expect(id).toBe(1);
    expect(payload).toMatchObject({
      code: "EVT-1", name: "Old", venue: "Hall", category: "concert",
      price: "100.00", seats_available: 50,
    });
    expect(typeof payload.tickets).toBe("undefined");
    expect(payload.starts_at).toMatch(/T.*Z|[+-]\d{2}:\d{2}$/);
  });
});
