import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Register from "./Register";

const mocks = vi.hoisted(() => ({ register: vi.fn() }));

vi.mock("../context/AuthContext", () => ({
  useAuth: () => ({ register: mocks.register }),
}));

const renderRegister = () =>
  render(
    <MemoryRouter>
      <Register />
    </MemoryRouter>
  );

describe("Register page", () => {
  beforeEach(() => {
    mocks.register.mockReset();
  });

  it("keeps input focus while typing", async () => {
    const user = userEvent.setup();
    renderRegister();
    for (const [label, text] of [
      ["Username", "demo"],
      ["Email", "demo@example.com"],
      ["Password", "secret123"],
      ["Confirm password", "secret123"],
    ]) {
      const input = screen.getByLabelText(label);
      await user.type(input, text);
      expect(input).toHaveValue(text);
      expect(input).toHaveFocus();
    }
  });
});
