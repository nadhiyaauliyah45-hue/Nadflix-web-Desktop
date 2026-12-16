import { useApp } from "../context/AppContext";

// Layar pembuka saat sesi login sedang diperiksa
export default function BootScreen() {
  const { t } = useApp();

  return (
    <main
      role="status"
      aria-live="polite"
      className="grid min-h-screen place-items-center bg-[#101014] text-[#F5F0E8]"
    >
      <div className="flex flex-col items-center gap-6">
        <img src="/logo.png" alt="NADFLIX" className="w-[min(320px,70vw)]" />
        <div className="h-1 w-44 overflow-hidden rounded-full bg-white/10">
          <div className="skel h-full w-full" />
        </div>
        <p className="text-sm text-[#aaa5a7]">{t("boot.loading")}</p>
      </div>
    </main>
  );
}
