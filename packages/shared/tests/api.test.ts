import { describe, it, expect, beforeEach, vi } from "vitest";

const loadApi = async (viteUrl: string) => {
  vi.resetModules();
  vi.stubEnv("VITE_API_URL", viteUrl);
  const session = await import("../src/session");
  const api = await import("../src/api");
  return { api, session };
};

describe("API_BASE", () => {
  it.each([
    ["https://x.com", "https://x.com/api"],
    ["https://x.com/", "https://x.com/api"],
    ["https://x.com/api", "https://x.com/api"],
    ["https://x.com/api/", "https://x.com/api"],
    ["", "/api"],
  ])("%s -> %s", async (input, expected) => {
    const { api } = await loadApi(input);
    expect(api.API_BASE).toBe(expected);
  });
});

describe("classifyError + interceptor", () => {
  let mod: Awaited<ReturnType<typeof loadApi>>;
  let events: string[];

  beforeEach(async () => {
    localStorage.clear();
    mod = await loadApi("https://x.com");
    events = [];
    window.addEventListener("nf:connection", ((e: CustomEvent) => events.push(e.detail.status)) as unknown as EventListener);
  });

  const fail = (config: any, status?: number, data: any = {}) => {
    const err: any = new Error("x");
    err.config = config;
    if (status) err.response = { status, data, config };
    return err;
  };

  it("classifyError", () => {
    const c = mod.api.classifyError;
    expect(c(fail({}))).toBe("server");
    expect(c(fail({}, 503, { maintenance: true }))).toBe("maintenance");
    expect(c(fail({}, 502))).toBe("server");
    expect(c(fail({}, 404))).toBeNull();
    expect(c(fail({}, 500))).toBeNull();
  });

  it("mengirim Bearer token, emit maintenance lalu ok saat pulih", async () => {
    await mod.session.initSession();
    mod.session.setToken("TKN");
    let seenAuth: unknown;

    mod.api.default.defaults.adapter = async (config: any) => {
      seenAuth = config.headers.Authorization;
      throw fail(config, 503, { maintenance: true });
    };
    await expect(mod.api.default.get("/movies")).rejects.toBeTruthy();
    expect(seenAuth).toBe("Bearer TKN");
    expect(events).toContain("maintenance");

    mod.api.default.defaults.adapter = async (config: any) => ({ data: {}, status: 200, statusText: "OK", headers: {}, config });
    await mod.api.default.get("/movies");
    expect(events.at(-1)).toBe("ok");
  });

  it("401 pada endpoint biasa menghapus token; 401 pada login tidak", async () => {
    const unauth = vi.fn();
    window.addEventListener("nf:unauthorized", unauth);
    mod.session.setToken("TKN");
    mod.api.default.defaults.adapter = async (config: any) => {
      throw fail(config, 401);
    };

    await expect(mod.api.default.post("/auth/login", {})).rejects.toBeTruthy();
    expect(mod.session.getToken()).toBe("TKN");
    expect(unauth).not.toHaveBeenCalled();

    await expect(mod.api.default.get("/movies")).rejects.toBeTruthy();
    expect(mod.session.getToken()).toBeNull();
    expect(unauth).toHaveBeenCalledTimes(1);
  });
});
