import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  clearToken,
  configureTokenStorage,
  createKeyringStorage,
  getToken,
  initSession,
  localStorageBackend,
  setToken,
} from "../src/session";

const flush = () => new Promise((r) => setTimeout(r, 0));

// Keyring palsu di memori (meniru perintah Tauri token_get/token_set/token_clear)
const fakeKeyring = () => {
  const store = { value: null as string | null };
  const invoke = vi.fn(async (cmd: string, args?: Record<string, unknown>) => {
    if (cmd === "token_get") return store.value;
    if (cmd === "token_set") { store.value = args!.token as string; return null; }
    if (cmd === "token_clear") { store.value = null; return null; }
    throw new Error("perintah tidak dikenal");
  });
  return { store, invoke };
};

describe("sesi (localStorage / web)", () => {
  beforeEach(() => {
    localStorage.clear();
    configureTokenStorage(localStorageBackend);
    clearToken();
  });

  it("set -> tersimpan di key nf-token dan bisa dimuat ulang; clear menghapus", async () => {
    setToken("abc");
    await flush();
    expect(localStorage.getItem("nf-token")).toBe("abc");
    expect(getToken()).toBe("abc");

    clearToken();
    await flush();
    expect(getToken()).toBeNull();
    expect(localStorage.getItem("nf-token")).toBeNull();

    localStorage.setItem("nf-token", "dari-sesi-lama");
    await initSession();
    expect(getToken()).toBe("dari-sesi-lama");
  });
});

describe("sesi (keyring / desktop)", () => {
  beforeEach(() => {
    localStorage.clear();
    clearToken();
  });

  it("token disimpan ke keyring dan TIDAK ke localStorage", async () => {
    const { store, invoke } = fakeKeyring();
    configureTokenStorage(createKeyringStorage(invoke));
    await initSession();

    setToken("rahasia");
    await flush();
    expect(store.value).toBe("rahasia");
    expect(localStorage.getItem("nf-token")).toBeNull();
    expect(getToken()).toBe("rahasia");
  });

  it("memuat token dari keyring saat start", async () => {
    const { store, invoke } = fakeKeyring();
    store.value = "tersimpan";
    configureTokenStorage(createKeyringStorage(invoke));
    await initSession();
    expect(getToken()).toBe("tersimpan");
  });

  it("memigrasikan token lama dari localStorage ke keyring lalu menghapus salinan lama", async () => {
    const { store, invoke } = fakeKeyring();
    localStorage.setItem("nf-token", "lama");
    configureTokenStorage(createKeyringStorage(invoke));
    await initSession();
    expect(getToken()).toBe("lama");
    expect(store.value).toBe("lama");
    expect(localStorage.getItem("nf-token")).toBeNull();
  });

  it("logout menghapus di keyring dan localStorage", async () => {
    const { store, invoke } = fakeKeyring();
    store.value = "x";
    localStorage.setItem("nf-token", "y");
    configureTokenStorage(createKeyringStorage(invoke));
    await initSession();
    clearToken();
    await flush();
    expect(store.value).toBeNull();
    expect(localStorage.getItem("nf-token")).toBeNull();
    expect(getToken()).toBeNull();
  });

  it("keyring gagal -> jatuh ke localStorage (login tetap bisa dipakai)", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const invoke = vi.fn(async () => { throw new Error("keyring tidak tersedia"); });
    configureTokenStorage(createKeyringStorage(invoke));
    await initSession();

    setToken("cadangan");
    await flush();
    expect(localStorage.getItem("nf-token")).toBe("cadangan");
    expect(getToken()).toBe("cadangan");
  });
});
