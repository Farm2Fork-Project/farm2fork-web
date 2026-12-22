import { render, screen } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import { ApiError } from "@/lib/api/contracts";
import TransporterPage from "./page";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/lib/auth/firebase-web-auth-repository.ts", () => ({
  FirebaseWebAuthRepository: class {
    resolveSession = async () => null;
    getCurrentSession = async () => null;
    resumeSession = async () => null;
    resumeGoogleRedirect = async () => null;
  },
}));

const getCurrentUser = vi.hoisted(() => vi.fn());
vi.mock("@/lib/auth/role-auth-repository.ts", () => ({
  RoleAuthRepository: class { getCurrentUser = getCurrentUser; },
}));

beforeEach(() => {
  getCurrentUser.mockReset();
  getCurrentUser.mockRejectedValue(new ApiError(401, "Your session has expired.", {
    message: "Session cookie is missing",
  }));
});

test("the transporter web portal offers a real sign-in flow", async () => {
  render(<TransporterPage />);
  expect(await screen.findByRole("button", { name: /log in/i })).toBeVisible();
  expect(screen.queryByText("Your session has expired.")).not.toBeInTheDocument();
});


test("an invalid session cookie has a clear sign-in message after reload", async () => {
  getCurrentUser.mockRejectedValueOnce(new ApiError(401, "Your session has expired.", {
    message: "Invalid or expired Firebase session",
  }));

  render(<TransporterPage />);
  expect(await screen.findByText("Your session has expired.")).toBeVisible();
});
