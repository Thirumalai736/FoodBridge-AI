import { describe, it, expect, beforeEach } from "vitest";
import { authSlice, loginStart, loginSuccess, loginFailure, logout, clearAuthError, updateUserPartial } from "../store";

describe("Auth Redux Slice", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("should have correct initial state", () => {
    const state = authSlice.reducer(undefined, { type: "@@INIT" });
    expect(state.loading).toBe(false);
    expect(state.error).toBeNull();
  });

  it("should handle loginStart", () => {
    const state = authSlice.reducer(undefined, loginStart());
    expect(state.loading).toBe(true);
    expect(state.error).toBeNull();
  });

  it("should handle loginSuccess and persist to localStorage", () => {
    const user = { id: 1, username: "testdonor", role: "DONOR", status: "ACTIVE" };
    const token = "mock-jwt-token-123";

    const state = authSlice.reducer(undefined, loginSuccess({ user, token }));
    expect(state.loading).toBe(false);
    expect(state.user).toEqual(user);
    expect(state.token).toBe(token);

    expect(localStorage.getItem("foodbridge_token")).toBe(token);
    expect(JSON.parse(localStorage.getItem("foodbridge_user"))).toEqual(user);
  });

  it("should handle loginFailure", () => {
    const state = authSlice.reducer(undefined, loginFailure("Invalid credentials"));
    expect(state.loading).toBe(false);
    expect(state.error).toBe("Invalid credentials");
  });

  it("should handle logout and purge localStorage", () => {
    localStorage.setItem("foodbridge_token", "existing-token");
    localStorage.setItem("foodbridge_user", JSON.stringify({ id: 2, role: "NGO" }));

    const state = authSlice.reducer(
      { user: { id: 2, role: "NGO" }, token: "existing-token", loading: false, error: null },
      logout()
    );

    expect(state.user).toBeNull();
    expect(state.token).toBeNull();
    expect(localStorage.getItem("foodbridge_token")).toBeNull();
    expect(localStorage.getItem("foodbridge_user")).toBeNull();
  });

  it("should handle clearAuthError", () => {
    const stateWithErr = { user: null, token: null, loading: false, error: "Some error" };
    const state = authSlice.reducer(stateWithErr, clearAuthError());
    expect(state.error).toBeNull();
  });

  it("should handle updateUserPartial", () => {
    const initial = {
      user: { id: 1, username: "donor1", role: "DONOR", status: "ACTIVE" },
      token: "tok",
      loading: false,
      error: null
    };
    const state = authSlice.reducer(initial, updateUserPartial({ phone: "+91 9876543210" }));
    expect(state.user.phone).toBe("+91 9876543210");
    expect(state.user.username).toBe("donor1");
    expect(JSON.parse(localStorage.getItem("foodbridge_user")).phone).toBe("+91 9876543210");
  });
});