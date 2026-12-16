import { invoke } from "@tauri-apps/api/core";
import { configureTokenStorage, createKeyringStorage, registerPlatform } from "@nadflix/shared";
import { mountApp } from "@nadflix/ui";
import { createDesktopPlatform } from "./platform.js";

async function start() {
  // Token login disimpan di Windows Credential Manager (bukan localStorage)
  configureTokenStorage(createKeyringStorage(invoke));
  registerPlatform(await createDesktopPlatform());

  await mountApp(document.getElementById("root"));
}

start();
