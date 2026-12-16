import axios, { AxiosError, type AxiosAdapter, type InternalAxiosRequestConfig } from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "./index";

type Route = (config: InternalAxiosRequestConfig) => { status: number; data?: unknown };

const respond = (config: InternalAxiosRequestConfig, status: number, data: unknown = {}) => {
  const response = { status, statusText: String(status), data, headers: {}, config };
  if (status >= 400) {
    return Promise.reject(new AxiosError("fail", String(status), config, null, response));
  }
  return Promise.resolve(response);
};

const useAdapter = (route: Route) => {
  const adapter: AxiosAdapter = (config) => {
    const { status, data } = route(config);
    return respond(config, status, data);
  };
  api.defaults.adapter = adapter;
};

const setPath = (path: string) => window.history.replaceState({}, "", path);

describe("api 401 recovery", () => {
  const originalAdapter = api.defaults.adapter;

  beforeEach(() => {
    vi.restoreAllMocks();
    const storage = new Map<string, string>();
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      value: {
        getItem: (key: string) => storage.get(key) ?? null,
        setItem: (key: string, value: string) => void storage.set(key, value),
        removeItem: (key: string) => void storage.delete(key),
      },
    });
    localStorage.setItem("mermaiddash-auth-enabled", "true");
    localStorage.setItem("mermaiddash-user", JSON.stringify({ id: "u1" }));
    // csrf token + auth status go through plain axios.get
    vi.spyOn(axios, "get").mockImplementation(async (url: string) => {
      if (url.includes("/csrf-token")) return { data: { token: "t", header: "x-csrf-token" } };
      if (url.includes("/auth/status")) return { data: { authEnabled: true } };
      if (url.includes("/auth/me")) return { data: { user: { id: "u1" } } };
      throw new Error(`unexpected GET ${url}`);
    });
  });

  afterEach(() => {
    api.defaults.adapter = originalAdapter;
    setPath("/");
  });

  it("refreshes an expired token on share-link pages instead of dead-ending", async () => {
    setPath("/shared/abc");
    let drawingCalls = 0;
    let refreshed = false;
    useAdapter((config) => {
      if (config.url === "/auth/refresh") {
        refreshed = true;
        return { status: 200 };
      }
      drawingCalls += 1;
      return refreshed ? { status: 200, data: { id: "abc" } } : { status: 401 };
    });

    const res = await api.get("/drawings/abc");
    expect(res.data).toEqual({ id: "abc" });
    expect(refreshed).toBe(true);
    expect(drawingCalls).toBe(2);
  });

  it("keeps the session when another tab already won the refresh race", async () => {
    setPath("/editor/abc");
    let drawingCalls = 0;
    useAdapter((config) => {
      // This tab's single-use refresh token was already rotated elsewhere.
      if (config.url === "/auth/refresh") return { status: 401 };
      drawingCalls += 1;
      return drawingCalls === 1 ? { status: 401 } : { status: 200, data: { id: "abc" } };
    });

    const res = await api.get("/drawings/abc");
    expect(res.data).toEqual({ id: "abc" });
    expect(localStorage.getItem("mermaiddash-user")).not.toBeNull();
  });
});
