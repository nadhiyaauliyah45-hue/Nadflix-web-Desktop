import { describe, it, expect, vi, beforeEach } from "vitest";
import { isDesktop, openExternal, registerPlatform } from "../src/platform";

describe("platform", () => {
  beforeEach(() => registerPlatform(null));

  it("web: memakai window.open untuk http(s) dan menolak skema lain", async () => {
    const open = vi.spyOn(window, "open").mockImplementation(() => null);
    expect(isDesktop()).toBe(false);

    await openExternal("https://youtube.com/watch?v=1");
    expect(open).toHaveBeenCalledTimes(1);

    await openExternal("javascript:alert(1)");
    await openExternal("file:///C:/Windows/System32/calc.exe");
    expect(open).toHaveBeenCalledTimes(1);
  });

  it("desktop: memakai handler native, bukan window.open", async () => {
    const open = vi.spyOn(window, "open").mockImplementation(() => null);
    const native = vi.fn(async () => {});
    registerPlatform({ kind: "desktop", appVersion: "1.0.0", openExternal: native });

    expect(isDesktop()).toBe(true);
    await openExternal("https://example.org");
    expect(native).toHaveBeenCalledWith("https://example.org");
    expect(open).not.toHaveBeenCalled();
  });

  it("desktop: handler native gagal -> fallback window.open", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const open = vi.spyOn(window, "open").mockImplementation(() => null);
    registerPlatform({
      kind: "desktop",
      appVersion: "1.0.0",
      openExternal: async () => { throw new Error("gagal"); },
    });
    await openExternal("https://example.org");
    expect(open).toHaveBeenCalledTimes(1);
  });
});
