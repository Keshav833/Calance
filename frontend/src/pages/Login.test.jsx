import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Login from "./Login";

const mocks = vi.hoisted(() => ({ login: vi.fn() }));

vi.mock("../context/AuthContext", () => ({
  useAuth: () => ({ login: mocks.login }),
}));

const renderLogin = () =>
  render(
    <MemoryRouter>
      <Login />
    </MemoryRouter>
  );

const fillAndSubmit = (username, password) => {
  fireEvent.change(screen.getByLabelText("Username"), { target: { value: username } });
  fireEvent.change(screen.getByLabelText("Password"), { target: { value: password } });
  fireEvent.click(screen.getByRole("button", { name: /log in/i }));
};

describe("Login page", () => {
  beforeEach(() => {
    mocks.login.mockReset();
  });

  it("shows client-side validation errors and does not call login", () => {
    renderLogin();
    fireEvent.click(screen.getByRole("button", { name: /log in/i }));
    expect(screen.getByText("Username is required.")).toBeInTheDocument();
    expect(screen.getByText("Password is required.")).toBeInTheDocument();
    expect(mocks.login).not.toHaveBeenCalled();
  });

  it("calls login with credentials and disables submit while pending", async () => {
    let resolveLogin;
    mocks.login.mockReturnValue(new Promise((res) => (resolveLogin = res)));
    renderLogin();
    fillAndSubmit("demo", "secret");
    expect(mocks.login).toHaveBeenCalledWith("demo", "secret");
    expect(screen.getByRole("button", { name: /logging in/i })).toBeDisabled();
    resolveLogin();
  });

  it("shows a detail error from the server", async () => {
    mocks.login.mockRejectedValue({ response: { data: { detail: "Invalid credentials." } } });
    renderLogin();
    fillAndSubmit("demo", "wrong");
    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid credentials.");
  });

  it("shows field errors under the matching inputs", async () => {
    mocks.login.mockRejectedValue({
      response: { data: { username: ["This field is required."], password: ["Too short."] } },
    });
    renderLogin();
    fillAndSubmit("demo", "secret");
    expect(await screen.findByText("This field is required.")).toBeInTheDocument();
    expect(screen.getByText("Too short.")).toBeInTheDocument();
  });

  it("keeps input focus while typing", async () => {
    const user = userEvent.setup();
    renderLogin();
    for (const [label, text] of [
      ["Username", "demo"],
      ["Password", "secret"],
    ]) {
      const input = screen.getByLabelText(label);
      await user.type(input, text);
      expect(input).toHaveValue(text);
      expect(input).toHaveFocus();
    }
  });
});
