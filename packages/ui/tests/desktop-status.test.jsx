import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";

vi.mock("../src/context/AppContext", () => ({
  useApp: () => ({
    t: (key, vars = {}) =>
      Object.entries(vars).reduce((text, [k, v]) => text.replace(`{${k}}`, v), key),
  }),
}));

afterEach(() => cleanup());

const load = async (platform) => {
  vi.resetModules();
  const shared = await import("@nadflix/shared");
  shared.registerPlatform(platform);
  const { default: DesktopStatus } = await import("../src/components/DesktopStatus");
  render(<DesktopStatus />);
};

describe("DesktopStatus", () => {
  it("web (tanpa platform): tidak menampilkan apa pun", async () => {
    await load(null);
    expect(document.body.textContent).toBe("");
  });

  it("desktop tanpa updater: hanya menampilkan versi", async () => {
    await load({ kind: "desktop", appVersion: "1.2.3", openExternal: async () => {} });
    expect(screen.getByText("update.version")).toBeTruthy();
    expect(screen.queryByText("update.check")).toBeNull();
  });

  it("ada versi baru -> tampil, lalu install memanggil updater.install", async () => {
    const install = vi.fn(async () => {});
    await load({
      kind: "desktop",
      appVersion: "1.0.0",
      openExternal: async () => {},
      updater: { check: async () => ({ version: "1.1.0" }), install },
    });
    await waitFor(() => expect(screen.getByText("update.available")).toBeTruthy());
    fireEvent.click(screen.getByText("update.install"));
    await waitFor(() => expect(install).toHaveBeenCalledTimes(1));
  });

  it("sudah terbaru: pengecekan manual menampilkan pesan terbaru", async () => {
    await load({
      kind: "desktop",
      appVersion: "1.0.0",
      openExternal: async () => {},
      updater: { check: async () => null, install: async () => {} },
    });
    fireEvent.click(await screen.findByText("update.check"));
    await waitFor(() => expect(screen.getByText("update.latest")).toBeTruthy());
  });

  it("pengecekan manual gagal -> pesan galat dan tombol coba lagi", async () => {
    await load({
      kind: "desktop",
      appVersion: "1.0.0",
      openExternal: async () => {},
      updater: { check: async () => { throw new Error("jaringan"); }, install: async () => {} },
    });
    fireEvent.click(await screen.findByText("update.check"));
    await waitFor(() => expect(screen.getByText("update.error")).toBeTruthy());
  });
});
