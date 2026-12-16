export { default as api, API_BASE, checkHealth, classifyError, getCurrentIssue, img } from "./api";
export type { HealthResult } from "./api";
export {
  clearToken,
  configureTokenStorage,
  createKeyringStorage,
  getToken,
  initSession,
  localStorageBackend,
  setToken,
} from "./session";
export type { TokenStorage } from "./session";
export { getPlatform, isDesktop, openExternal, registerPlatform } from "./platform";
export type { DesktopPlatform, UpdateInfo, UpdaterApi } from "./platform";
