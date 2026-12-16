import { useState } from "react";
import { ExternalLink, Play } from "lucide-react";
import { useApp } from "../context/AppContext";
import { REGIONS, getRegion, saveRegion, officialUrl } from "../constants";
import { img } from "@nadflix/shared";
import ExtLink from "./ExtLink";

// [kunci data, kunci teks judul kelompok]
const GROUPS = [
  ["flatrate", "watch.stream"],
  ["free", "watch.free"],
  ["ads", "watch.ads"],
  ["rent", "watch.rent"],
  ["buy", "watch.buy"],
];

export default function WatchProviders({ providers = {}, syncedAt }) {
  const { t, country, lang } = useApp();
  const [region, setRegion] = useState(getRegion);

  const data = providers[region];
  const groups = data ? GROUPS.filter(([key]) => data[key]?.length) : [];
  const syncedDate = syncedAt
    ? new Date(syncedAt).toLocaleDateString(lang === "id" ? "id-ID" : "en-US")
    : null;

  const changeRegion = (value) => {
    setRegion(value);
    saveRegion(value);
  };

  return (
    <section className="mt-10 rounded-2xl border border-bd bg-card p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-2xl font-bold">{t("watch.title")}</h2>

        <label className="flex items-center gap-2 text-sm text-tx2">
          {t("watch.region")}
          <select
            className="inp !w-auto !py-2"
            value={region}
            onChange={(e) => changeRegion(e.target.value)}
          >
            {REGIONS.map((code) => (
              <option key={code} value={code}>
                {country(code)}
              </option>
            ))}
          </select>
        </label>
      </div>

      {!groups.length && <p className="text-sm text-tx2">{t("watch.none")}</p>}

      {groups.map(([key, labelKey]) => (
        <div key={key} className="mb-5">
          <h3 className="mb-2 text-sm font-bold uppercase tracking-wide text-gold">
            {t(labelKey)}
          </h3>

          <div className="grid gap-3 sm:grid-cols-2">
            {data[key].map((provider) => {
              const officialSite = officialUrl(provider.name);

              return (
                <div
                  key={key + provider.id}
                  className="flex items-center gap-3 rounded-xl border border-bd bg-el p-3"
                >
                  {provider.logo ? (
                    <img
                      src={img(provider.logo, "w92")}
                      alt=""
                      loading="lazy"
                      className="h-11 w-11 rounded-lg"
                    />
                  ) : (
                    <div className="h-11 w-11 rounded-lg bg-bg2" />
                  )}

                  <div className="min-w-0 flex-1">
                    <b className="block truncate">{provider.name}</b>

                    <div className="mt-1 flex flex-wrap gap-2 text-xs">
                      {data.link && (
                        <ExtLink
                          href={data.link}
                          className="btn inline-flex items-center gap-1 !px-3 !py-1"
                        >
                          <Play size={12} />
                          {t("watch.open")}
                        </ExtLink>
                      )}

                      {officialSite && (
                        <ExtLink
                          href={officialSite}
                          className={[
                            "inline-flex items-center gap-1 rounded-full border border-bd",
                            "px-3 py-1 text-tx2 hover:border-gold hover:text-tx",
                          ].join(" ")}
                        >
                          <ExternalLink size={12} />
                          {t("watch.official")}
                        </ExtLink>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}

      <p className="mt-2 text-xs text-tx2">
        {t("watch.note")}
        {syncedDate && <> {t("watch.verified", { date: syncedDate })}.</>}
      </p>
    </section>
  );
}
