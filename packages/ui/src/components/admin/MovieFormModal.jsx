import { GENRE_LIST } from "../../constants";
import { useApp } from "../../context/AppContext";

function Field({ label, error, children }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block text-tx2">{label}</span>
      {children}
      {error && <span className="mt-1 block text-xs text-red-500">{error}</span>}
    </label>
  );
}

// Formulir tambah / ubah film (dalam bentuk modal)
export default function MovieFormModal({ form, setField, onSubmit, onClose }) {
  const { t, genre } = useApp();
  const { data, errors } = form;
  const isEdit = Boolean(form.id);

  // Menghubungkan input teks dengan state formulir
  const bind = (key) => ({
    value: data[key],
    onChange: (e) => setField(key, e.target.value),
  });

  const toggleGenre = (name) => {
    const selected = data.genres.includes(name)
      ? data.genres.filter((g) => g !== name)
      : [...data.genres, name];
    setField("genres", selected);
  };

  return (
    <div
      className="fixed inset-0 z-40 grid place-items-center overflow-y-auto bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t(isEdit ? "admin.formEdit" : "admin.formAdd")}
    >
      <form
        onSubmit={onSubmit}
        noValidate
        className="my-8 w-full max-w-2xl rounded-2xl border border-bd bg-bg p-6"
      >
        <h2 className="mb-4 font-display text-2xl font-bold">
          {t(isEdit ? "admin.formEdit" : "admin.formAdd")}
        </h2>

        {form.existing?.source === "tmdb" && (
          <p className="mb-4 rounded-lg border border-gold/50 bg-el p-3 text-xs text-tx2">
            {t("admin.noteImported")}
          </p>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("admin.fTitle")} error={errors.title}>
            <input autoFocus className="inp" {...bind("title")} />
          </Field>

          <Field label={t("admin.fTitleId")}>
            <input className="inp" {...bind("titleId")} />
          </Field>

          <Field label={t("admin.fOriginal")}>
            <input className="inp" {...bind("originalTitle")} />
          </Field>

          <Field label={t("admin.fTagline")}>
            <input className="inp" {...bind("tagline")} />
          </Field>

          <div className="sm:col-span-2">
            <Field label={t("admin.fOverview")} error={errors.overview}>
              <textarea rows={3} className="inp" {...bind("overview")} />
            </Field>
          </div>

          <div className="sm:col-span-2">
            <Field label={t("admin.fOverviewId")}>
              <textarea rows={3} className="inp" {...bind("overviewId")} />
            </Field>
          </div>

          <Field label={t("admin.fDate")} error={errors.releaseDate}>
            <input type="date" className="inp" {...bind("releaseDate")} />
          </Field>

          <Field label={t("admin.fRuntime")} error={errors.runtime}>
            <input inputMode="numeric" className="inp" {...bind("runtime")} />
          </Field>

          <Field label={t("admin.fRating")} error={errors.voteAverage}>
            <input inputMode="decimal" className="inp" {...bind("voteAverage")} />
          </Field>

          <Field label={t("admin.fDirector")}>
            <input className="inp" {...bind("director")} />
          </Field>

          <Field label={t("admin.fCountries")} error={errors.countryCodes}>
            <input className="inp" {...bind("countryCodes")} />
          </Field>

          <Field label={t("admin.fLang")}>
            <input className="inp" maxLength={5} {...bind("originalLanguage")} />
          </Field>

          <div className="sm:col-span-2">
            <span className="mb-1 block text-sm text-tx2">
              {t("admin.fGenres")}
            </span>
            <div className="flex flex-wrap gap-2">
              {GENRE_LIST.map(([, name]) => {
                const active = data.genres.includes(name);
                return (
                  <button
                    type="button"
                    key={name}
                    aria-pressed={active}
                    onClick={() => toggleGenre(name)}
                    className={`rounded-full border px-3 py-1 text-xs transition ${
                      active
                        ? "border-gold bg-ac text-white"
                        : "border-bd bg-card"
                    }`}
                  >
                    {genre(name)}
                  </button>
                );
              })}
            </div>
          </div>

          <Field label={t("admin.fTrailer")}>
            <input className="inp" {...bind("trailer")} />
          </Field>

          <Field label={t("admin.fPoster")} error={errors.posterUrl}>
            <input className="inp" {...bind("posterUrl")} />
          </Field>

          <div className="sm:col-span-2">
            <Field label={t("admin.fCast")}>
              <textarea rows={3} className="inp" {...bind("cast")} />
            </Field>
          </div>
        </div>

        {form.apiError && (
          <p role="alert" className="mt-4 text-sm text-red-500">
            {form.apiError}
          </p>
        )}

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-bd px-5 py-2"
          >
            {t("admin.cancel")}
          </button>
          <button disabled={form.saving} className="btn disabled:opacity-60">
            {form.saving ? t("admin.saving") : t("admin.save")}
          </button>
        </div>
      </form>
    </div>
  );
}
