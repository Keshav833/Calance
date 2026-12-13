import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider, useAuth } from "./AuthContext";

const mocks = vi.hoisted(() => ({
  apiGet: vi.fn(),
  apiPost: vi.fn(),
  getAccessToken: vi.fn(),
  setTokens: vi.fn(),
  clearTokens: vi.fn(),
}));

vi.mock("../api/client", () => ({
  default: { get: mocks.apiGet, post: mocks.apiPost },
  getAccessToken: mocks.getAccessToken,
  setTokens: mocks.setTokens,
  clearTokens: mocks.clearTokens,
}));

function Consumer() {
  const { user, isAuthenticated, isAdmin } = useAuth();
  return (
    <div>
      <span data-testid="auth">{isAuthenticated ? "auth" : "anon"}</span>
      <span data-testid="role">{isAdmin ? "admin" : "user"}</span>
      <span data-testid="username">{user?.username ?? "none"}</span>
    </div>
  );
}

describe("AuthContext", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("loads the user from /auth/me and exposes isAdmin", async () => {
    mocks.getAccessToken.mockReturnValue("token");
    mocks.apiGet.mockResolvedValue({
      data: { id: 1, username: "admin", email: "admin@example.com", is_staff: true },
    });

    render(
      <AuthProvider>
        <Consumer />
      </AuthProvider>
    );

    expect(await screen.findByTestId("username")).toHaveTextContent("admin");
    expect(screen.getByTestId("auth")).toHaveTextContent("auth");
    expect(screen.getByTestId("role")).toHaveTextContent("admin");
    expect(mocks.apiGet).toHaveBeenCalledWith("/auth/me");
  });

  it("is unauthenticated when no token exists", async () => {
    mocks.getAccessToken.mockReturnValue(null);

    render(
      <AuthProvider>
        <Consumer />
      </AuthProvider>
    );

    expect(await screen.findByTestId("auth")).toHaveTextContent("anon");
    expect(mocks.apiGet).not.toHaveBeenCalled();
  });
});
