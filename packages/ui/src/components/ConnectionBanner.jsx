import { useCallback, useEffect, useState } from "react";
import { WifiOff, ServerCrash, Wrench, RefreshCw, CheckCircle2 } from "lucide-react";
import { checkHealth, getCurrentIssue } from "@nadflix/shared";
import { useApp } from "../context/AppContext";

const ICONS = { offline: WifiOff, server: ServerCrash, maintenance: Wrench };

// Pemberitahuan: internet putus, server tidak terjangkau, atau server maintenance.
// Tombol "Coba Lagi" memeriksa /api/health; bila pulih, halaman dimuat ulang
// (login tetap bertahan karena token tersimpan).
export default function ConnectionBanner() {
  const { t } = useApp();
  const [issue, setIssue] = useState(getCurrentIssue);
  const [recovered, setRecovered] = useState(false);
  const [checking, setChecking] = useState(false);
  const [failedTry, setFailedTry] = useState(false);

  const retry = useCallback(async () => {
    setChecking(true);
    setFailedTry(false);
    const result = await checkHealth();
    setChecking(false);

    if (result.ok) {
      window.location.reload();
    } else {
      setIssue(result.kind);
      setFailedTry(true);
    }
  }, []);

  useEffect(() => {
    const onConnection = (e) => {
      if (e.detail.status === "ok") {
        setIssue(null);
        setRecovered(false);
      } else {
        setIssue(e.detail.status);
      }
    };
    const onOffline = () => setIssue("offline");
    const onOnline = () => retry();

    window.addEventListener("nf:connection", onConnection);
    window.addEventListener("offline", onOffline);
    window.addEventListener("online", onOnline);

    return () => {
      window.removeEventListener("nf:connection", onConnection);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("online", onOnline);
    };
  }, [retry]);

  // Selama ada masalah, cek berkala; bila server kembali, tawarkan muat ulang
  useEffect(() => {
    if (!issue || recovered) return;

    const timer = setInterval(async () => {
      const result = await checkHealth();
      if (result.ok) setRecovered(true);
    }, 10000);

    return () => clearInterval(timer);
  }, [issue, recovered]);

  if (!issue) return null;

  const Icon = recovered ? CheckCircle2 : ICONS[issue] || ServerCrash;
  const message = recovered
    ? t("conn.recovered")
    : failedTry
      ? t("conn.stillDown")
      : t(`conn.${issue}`);

  return (
    <div
      role="alert"
      className="fixed inset-x-0 bottom-4 z-50 flex justify-center px-4"
    >
      <div
        className={[
          "flex max-w-2xl items-center gap-3 rounded-2xl border bg-card px-5 py-3",
          "shadow-[0_8px_40px_rgba(0,0,0,.45)]",
          recovered ? "border-emerald-500/60" : "border-gold/60",
        ].join(" ")}
      >
        <Icon size={22} className={recovered ? "text-emerald-400" : "text-gold"} />
        <p className="text-sm text-tx">{message}</p>
        <button
          onClick={recovered ? () => window.location.reload() : retry}
          disabled={checking}
          className="btn flex shrink-0 items-center gap-2 !px-4 !py-2 text-sm disabled:opacity-60"
        >
          <RefreshCw size={15} className={checking ? "animate-spin" : ""} />
          {checking ? t("conn.checking") : recovered ? t("conn.reload") : t("conn.retry")}
        </button>
      </div>
    </div>
  );
}
