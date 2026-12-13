import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ProtectedRoute from "./ProtectedRoute";
import AdminRoute from "./AdminRoute";

const mocks = vi.hoisted(() => ({ useAuth: vi.fn() }));

vi.mock("../context/AuthContext", () => ({ useAuth: mocks.useAuth }));

describe("route guards", () => {
  beforeEach(() => mocks.useAuth.mockReset());

  it("ProtectedRoute redirects to /login when logged out", () => {
    mocks.useAuth.mockReturnValue({ isAuthenticated: false, isAdmin: false, loading: false });
    render(
      <MemoryRouter initialEntries={["/protected"]}>
        <Routes>
          <Route element={<ProtectedRoute />}>
            <Route path="/protected" element={<div>Secret</div>} />
          </Route>
          <Route path="/login" element={<div>LoginPage</div>} />
        </Routes>
      </MemoryRouter>
    );
    expect(screen.getByText("LoginPage")).toBeInTheDocument();
    expect(screen.queryByText("Secret")).not.toBeInTheDocument();
  });

  it("AdminRoute sends a non-admin to /", () => {
    mocks.useAuth.mockReturnValue({ isAuthenticated: true, isAdmin: false, loading: false, user: {} });
    render(
      <MemoryRouter initialEntries={["/admin"]}>
        <Routes>
          <Route element={<AdminRoute />}>
            <Route path="/admin" element={<div>AdminPanel</div>} />
          </Route>
          <Route path="/" element={<div>EventsHome</div>} />
        </Routes>
      </MemoryRouter>
    );
    expect(screen.getByText("EventsHome")).toBeInTheDocument();
    expect(screen.queryByText("AdminPanel")).not.toBeInTheDocument();
  });
});
