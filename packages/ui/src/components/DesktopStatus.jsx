import { useCallback, useEffect, useState } from "react";
import { getPlatform } from "@nadflix/shared";
import { useApp } from "../context/AppContext";

// Versi aplikasi dan pembaruan otomatis. Hanya tampil di NADFLIX Desktop.
// Pembaruan aplikasi terpisah dari pembaruan backend: update server tidak memerlukan install ulang.
export default function DesktopStatus() {
  const { t } = useApp();
  const platform = getPlatform();
  const updater = platform?.updater;
  const [state, setState] = useState({ status: "idle" });

  const check = useCallback(
    async (silent) => {
      if (!updater) return;
      setState({ status: "checking" });

      try {
        const info = await updater.check();
        setState(info ? { status: "available", info } : { status: silent ? "idle" : "latest" });
      } catch {
        setState({ status: silent ? "idle" : "error" });
      }
    },
    [updater]
  );

  // Pengecekan senyap saat aplikasi dibuka
  useEffect(() => {
    check(true);
  }, [check]);

  const install = async () => {
    const info = state.info;
    setState({ status: "downloading", info, percent: null });

    try {
      await updater.install((percent) =>
        setState((current) => ({ ...current, percent }))
      );
    } catch {
      setState({ status: "error" });
    }
  };

  if (!platform) return null;

  const { status, info, percent } = state;
  const link = "text-gold underline-offset-2 hover:underline disabled:opacity-60";

  return (
    <p className="mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs">
      <span>{t("update.version", { version: platform.appVersion })}</span>

      {updater && status === "idle" && (
        <button className={link} onClick={() => check(false)}>
          {t("update.check")}
        </button>
      )}
      {status === "checking" && <span>{t("update.checking")}</span>}
      {status === "latest" && <span>{t("update.latest")}</span>}
      {status === "error" && (
        <>
          <span>{t("update.error")}</span>
          <button className={link} onClick={() => check(false)}>
            {t("update.check")}
          </button>
        </>
      )}
      {status === "available" && (
        <>
          <span className="text-gold">{t("update.available", { version: info.version })}</span>
          <button className={link} onClick={install}>
            {t("update.install")}
          </button>
        </>
      )}
      {status === "downloading" && (
        <span>
          {percent == null ? t("update.downloading") : t("update.downloadingPercent", { percent })}
        </span>
      )}
    </p>
  );
}
