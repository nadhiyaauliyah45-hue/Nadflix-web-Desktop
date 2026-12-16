import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, act, waitFor, cleanup } from "@testing-library/react";

vi.mock("../src/context/AppContext", () => ({ useApp: () => ({ t: (k) => k }) }));

afterEach(() => cleanup());

describe("ConnectionBanner", () => {
  it("tampil saat maintenance; retry gagal -> stillDown; retry sukses -> reload", async () => {
    vi.resetModules();
    vi.stubEnv("VITE_API_URL", "https://x.com");
    const axios = (await import("axios")).default;
    const getSpy = vi.spyOn(axios, "get");
    const reload = vi.fn();
    Object.defineProperty(window, "location", {
      value: { ...window.location, reload },
      writable: true,
    });

    const { default: Banner } = await import("../src/components/ConnectionBanner");
    render(<Banner />);
    expect(screen.queryByRole("alert")).toBeNull();

    act(() => {
      window.dispatchEvent(new CustomEvent("nf:connection", { detail: { status: "maintenance" } }));
    });
    expect(screen.getByRole("alert").textContent).toContain("conn.maintenance");

    getSpy.mockRejectedValueOnce(Object.assign(new Error("net"), { response: undefined }));
    fireEvent.click(screen.getByText("conn.retry"));
    await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("conn.stillDown"));
    expect(reload).not.toHaveBeenCalled();

    getSpy.mockResolvedValueOnce({ data: { ok: true } });
    fireEvent.click(screen.getByText("conn.retry"));
    await waitFor(() => expect(reload).toHaveBeenCalled());
    expect(getSpy.mock.calls.at(-1)[0]).toBe("https://x.com/api/health");
  });

  it("event offline menampilkan pesan offline; status ok menyembunyikan", async () => {
    vi.resetModules();
    const { default: Banner } = await import("../src/components/ConnectionBanner");
    render(<Banner />);
    act(() => {
      window.dispatchEvent(new Event("offline"));
    });
    expect(screen.getByRole("alert").textContent).toContain("conn.offline");
    act(() => {
      window.dispatchEvent(new CustomEvent("nf:connection", { detail: { status: "ok" } }));
    });
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
