import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Search } from "lucide-react";
import { api, img } from "@nadflix/shared";
import { useApp } from "../context/AppContext";
import MovieFormModal from "../components/admin/MovieFormModal";
import ConfirmDialog from "../components/admin/ConfirmDialog";
import { EMPTY_FORM, toForm, toBody, validate } from "../utils/movieForm";

const COLUMNS = [
  "",
  "admin.colTitle",
  "admin.colYear",
  "admin.colRating",
  "admin.colSource",
  "admin.colActions",
];

export default function Admin() {
  const { t, loc, genre, user } = useApp();

  const [list, setList] = useState({ items: [], total: 0, pages: 1, loading: true });
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");
  const [queryInput, setQueryInput] = useState("");
  const [source, setSource] = useState("");

  const [form, setForm] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [toast, setToast] = useState("");

  const isAdmin = ["admin", "superadmin"].includes(user?.role);

  const loadMovies = () => {
    setList((prev) => ({ ...prev, loading: true }));

    return api
      .get("/movies", { params: { q: query, page, limit: 10, sort: "newest", source } })
      .then((res) =>
        setList({
          items: res.data.items,
          total: res.data.total,
          pages: res.data.pages,
          loading: false,
        })
      )
      .catch(() => setList((prev) => ({ ...prev, loading: false })));
  };

  useEffect(() => {
    if (isAdmin) loadMovies();
  }, [isAdmin, query, page, source]);

  // Esc menutup modal yang sedang terbuka
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") {
        setForm(null);
        setToDelete(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const showToast = (message) => {
    setToast(message);
    setTimeout(() => setToast(""), 2500);
  };

  const setField = (key, value) =>
    setForm((prev) => ({ ...prev, data: { ...prev.data, [key]: value } }));

  // ---------- Create ----------
  const openAdd = () =>
    setForm({
      id: null,
      data: EMPTY_FORM,
      existing: null,
      errors: {},
      saving: false,
      apiError: "",
    });

  // ---------- Update (muat dokumen lengkap lebih dulu) ----------
  const openEdit = async (movie) => {
    try {
      const { data } = await api.get(`/movies/${movie._id}`);
      setForm({
        id: movie._id,
        data: toForm(data),
        existing: data,
        errors: {},
        saving: false,
        apiError: "",
      });
    } catch {
      showToast(t("login.netError"));
    }
  };

  const saveMovie = async (e) => {
    e.preventDefault();

    const errors = validate(form.data, t);
    if (Object.keys(errors).length) {
      setForm({ ...form, errors });
      return;
    }

    setForm({ ...form, saving: true, apiError: "", errors: {} });

    try {
      const body = toBody(form.data, form.existing);

      if (form.id) await api.put(`/movies/${form.id}`, body);
      else await api.post("/movies", body);

      showToast(t(form.id ? "admin.toastUpdated" : "admin.toastCreated"));
      setForm(null);
      loadMovies();
    } catch (err) {
      const apiError = err.response?.data?.message || t("login.netError");
      setForm((prev) => ({ ...prev, saving: false, apiError }));
    }
  };

  // ---------- Delete ----------
  const deleteMovie = async () => {
    try {
      await api.delete(`/movies/${toDelete._id}`);
      showToast(t("admin.toastDeleted"));
      setToDelete(null);

      // Bila baris terakhir di halaman ini terhapus, mundur satu halaman
      if (list.items.length === 1 && page > 1) setPage(page - 1);
      else loadMovies();
    } catch (err) {
      showToast(err.response?.data?.message || t("login.netError"));
      setToDelete(null);
    }
  };

  if (!isAdmin) {
    return <p className="p-20 text-center text-tx2">{t("admin.forbidden")}</p>;
  }

  return (
    <main className="mx-auto max-w-6xl px-[5vw] py-12">
      {/* Judul dan tombol tambah */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-4xl font-bold">{t("admin.title")}</h1>
        <button onClick={openAdd} className="btn inline-flex items-center gap-2">
          <Plus size={18} />
          {t("admin.add")}
        </button>
      </div>

      {/* Pencarian dan filter sumber */}
      <div className="mb-4 flex flex-wrap gap-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setQuery(queryInput);
          }}
          className="flex min-w-[220px] flex-1 gap-2"
        >
          <input
            className="inp"
            value={queryInput}
            onChange={(e) => setQueryInput(e.target.value)}
            placeholder={t("admin.search")}
            aria-label={t("admin.search")}
          />
          <button className="btn" aria-label={t("search.btn")}>
            <Search size={18} />
          </button>
        </form>

        <select
          className="inp !w-auto"
          value={source}
          onChange={(e) => {
            setPage(1);
            setSource(e.target.value);
          }}
          aria-label={t("admin.colSource")}
        >
          <option value="">{t("admin.all")}</option>
          <option value="tmdb">{t("admin.srcTmdb")}</option>
          <option value="manual">{t("admin.srcManual")}</option>
        </select>
      </div>

      <p className="mb-3 text-sm text-tx2">
        {t("results.count", { n: list.total })}
      </p>

      {/* Tabel film */}
      <div className="overflow-x-auto rounded-2xl border border-bd bg-card">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-bd bg-el text-tx2">
            <tr>
              {COLUMNS.map((key, i) => (
                <th key={i} className="px-4 py-3 font-medium">
                  {key && t(key)}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {list.loading &&
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i}>
                  <td colSpan={6} className="p-3">
                    <div className="skel h-10 rounded-lg" />
                  </td>
                </tr>
              ))}

            {!list.loading && list.items.length === 0 && (
              <tr>
                <td colSpan={6} className="p-8 text-center text-tx2">
                  {t("admin.empty")}
                </td>
              </tr>
            )}

            {!list.loading &&
              list.items.map((movie) => {
                const poster = movie.posterUrl || img(movie.posterPath, "w92");
                const title = loc(movie).title;
                const isManual = movie.source === "manual";

                return (
                  <tr key={movie._id} className="border-b border-bd last:border-0">
                    <td className="px-4 py-2">
                      {poster ? (
                        <img
                          src={poster}
                          alt=""
                          loading="lazy"
                          className="h-14 w-10 rounded object-cover"
                        />
                      ) : (
                        <div className="h-14 w-10 rounded bg-bg2" />
                      )}
                    </td>

                    <td className="px-4 py-2 font-medium">
                      {title}
                      <div className="text-xs text-tx2">
                        {movie.genres
                          ?.slice(0, 3)
                          .map((g) => genre(g.name))
                          .join(", ")}
                      </div>
                    </td>

                    <td className="px-4 py-2">{movie.releaseYear}</td>
                    <td className="px-4 py-2">{movie.voteAverage?.toFixed(1)}</td>

                    <td className="px-4 py-2">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-xs ${
                          isManual ? "border-gold text-gold" : "border-bd text-tx2"
                        }`}
                      >
                        {isManual ? t("admin.srcManual") : t("admin.srcTmdb")}
                      </span>
                    </td>

                    <td className="px-4 py-2">
                      <div className="flex gap-2">
                        <button
                          onClick={() => openEdit(movie)}
                          aria-label={`${t("admin.edit")}: ${title}`}
                          className={[
                            "inline-flex items-center gap-1 rounded-full border border-bd",
                            "px-3 py-1 hover:border-gold",
                          ].join(" ")}
                        >
                          <Pencil size={14} />
                          {t("admin.edit")}
                        </button>

                        <button
                          onClick={() => setToDelete(movie)}
                          aria-label={`${t("admin.delete")}: ${title}`}
                          className={[
                            "inline-flex items-center gap-1 rounded-full border",
                            "border-red-500 px-3 py-1 text-red-500 hover:bg-red-500",
                            "hover:text-white",
                          ].join(" ")}
                        >
                          <Trash2 size={14} />
                          {t("admin.delete")}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="mt-6 flex items-center justify-center gap-3">
        <button
          disabled={page <= 1}
          onClick={() => setPage(page - 1)}
          className="inp !w-auto disabled:opacity-40"
        >
          {t("page.prev")}
        </button>

        <span className="text-tx2">
          {page} / {list.pages || 1}
        </span>

        <button
          disabled={page >= list.pages}
          onClick={() => setPage(page + 1)}
          className="inp !w-auto disabled:opacity-40"
        >
          {t("page.next")}
        </button>
      </div>

      {/* Modal formulir dan konfirmasi hapus */}
      {form && (
        <MovieFormModal
          form={form}
          setField={setField}
          onSubmit={saveMovie}
          onClose={() => setForm(null)}
        />
      )}

      {toDelete && (
        <ConfirmDialog
          title={t("admin.confirmTitle")}
          text={t("admin.confirmText", { title: loc(toDelete).title })}
          confirmLabel={t("admin.delete")}
          cancelLabel={t("admin.cancel")}
          onConfirm={deleteMovie}
          onCancel={() => setToDelete(null)}
        />
      )}

      {toast && (
        <div
          role="status"
          className={[
            "fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full",
            "border border-gold bg-el px-5 py-2 shadow-[0_0_20px_var(--gold)]",
          ].join(" ")}
        >
          {toast}
        </div>
      )}
    </main>
  );
}
