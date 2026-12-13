import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import Login from "../pages/Login";
import Register from "../pages/Register";

const mocks = vi.hoisted(() => ({ login: vi.fn(), register: vi.fn() }));

vi.mock("../context/AuthContext", () => ({
  useAuth: () => ({ login: mocks.login, register: mocks.register }),
}));

const renderPage = (ui) => render(<MemoryRouter>{ui}</MemoryRouter>);

describe("password visibility toggle", () => {
  it("Login: flips input type, keeps value, aria-pressed and focus in the form", async () => {
    const user = userEvent.setup();
    renderPage(<Login />);
    const input = screen.getByLabelText("Password");
    await user.type(input, "secret123");

    const toggle = screen.getByRole("button", { name: "Reveal" });
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    await user.click(toggle);

    expect(input).toHaveAttribute("type", "text");
    expect(input).toHaveValue("secret123");
    expect(screen.getByRole("button", { name: "Hide" })).toHaveAttribute("aria-pressed", "true");
    expect(document.activeElement?.closest("form")).not.toBeNull();

    await user.click(screen.getByRole("button", { name: "Hide" }));
    expect(input).toHaveAttribute("type", "password");
    expect(input).toHaveValue("secret123");
  });

  it("Register: flips the password input type and keeps the value", async () => {
    const user = userEvent.setup();
    renderPage(<Register />);
    const input = screen.getByLabelText("Password");
    await user.type(input, "secret123");

    const toggle = screen.getAllByRole("button", { name: "Reveal" })[0];
    await user.click(toggle);

    expect(input).toHaveAttribute("type", "text");
    expect(input).toHaveValue("secret123");
    expect(document.activeElement?.closest("form")).not.toBeNull();
  });
});
