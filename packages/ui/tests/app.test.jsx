import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";
import { HashRouter } from "react-router-dom";

let me; // balasan /auth/me, atau "maint"

beforeEach(() => {
  localStorage.clear();
  window.location.hash = "";
});
afterEach(() => cleanup());

const reply = (config, status, data) => {
  const res = { data, status, statusText: "", headers: {}, config };
  if (status >= 400) {
    const err = new Error("x");
    err.config = config;
    err.response = res;
    throw err;
  }
  return res;
};

const setup = async (adapter) => {
  vi.resetModules();
  vi.stubEnv("VITE_API_URL", "https://x.com");
  const shared = await import("@nadflix/shared");
  shared.api.defaults.adapter = adapter;
  await shared.initSession();
  const { AppProvider } = await import("../src/context/AppContext");
  const { default: App } = await import("../src/App");
  render(
    <HashRouter>
      <AppProvider>
        <App />
      </AppProvider>
    </HashRouter>
  );
  return shared;
};

const normalAdapter = async (config) => {
  if (me === "maint" && config.url !== "/auth/login") return reply(config, 503, { maintenance: true });
  if (config.url === "/auth/me") return reply(config, 200, me);
  if (config.url === "/auth/login")
    return reply(config, 200, { token: "T1", user: { id: 1, name: "Nad", email: "n@n.com", role: "user" } });
  if (config.url.startsWith("/movies"))
    return reply(config, 200, { items: [], total: 0, pages: 0, genres: [], countries: [], providers: [] });
  return reply(config, 404, {});
};

describe("App end-to-end (API tiruan)", () => {
  it("tanpa token -> halaman Login", async () => {
    me = null;
    await setup(normalAdapter);
    expect(await screen.findByPlaceholderText(/email/i)).toBeTruthy();
    expect(screen.queryByText("Catalog")).toBeNull();
  });

  it("login -> Home + Navbar tanpa menu Admin; logout menghapus token", async () => {
    me = null;
    const shared = await setup(normalAdapter);
    fireEvent.change(await screen.findByPlaceholderText(/email/i), { target: { value: "n@n.com" } });
    fireEvent.change(screen.getByPlaceholderText(/password/i), { target: { value: "123456" } });
    fireEvent.submit(screen.getByPlaceholderText(/password/i).closest("form"));

    await screen.findByText("Catalog");
    expect(shared.getToken()).toBe("T1");
    expect(screen.queryByText("Admin")).toBeNull();
    expect(window.location.hash).toBe("#/home");

    fireEvent.click(screen.getByText("Sign out"));
    expect(await screen.findByPlaceholderText(/email/i)).toBeTruthy();
    expect(shared.getToken()).toBeNull();
  });

  it("token tersimpan + role admin -> langsung Home dengan menu Admin", async () => {
    localStorage.setItem("nf-token", "T0");
    me = { id: 1, name: "Boss", email: "b@b.com", role: "admin" };
    await setup(normalAdapter);
    expect(await screen.findByText("Admin")).toBeTruthy();
    expect(screen.getByText("Catalog")).toBeTruthy();
  });

  it("server maintenance saat start: banner tetap tampil dan token tidak dihapus", async () => {
    localStorage.setItem("nf-token", "T0");
    me = "maint";
    const shared = await setup(normalAdapter);
    await waitFor(() => expect(screen.getByRole("alert").textContent).toMatch(/maintenance/i));
    expect(shared.getToken()).toBe("T0");
    expect(screen.getByText("Try again")).toBeTruthy();
  });

  it("token ditolak server (401) -> token dihapus, kembali ke Login", async () => {
    localStorage.setItem("nf-token", "BAD");
    const shared = await setup(async (config) => reply(config, 401, {}));
    expect(await screen.findByPlaceholderText(/email/i)).toBeTruthy();
    expect(shared.getToken()).toBeNull();
  });
});
