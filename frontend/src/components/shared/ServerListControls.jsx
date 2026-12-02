import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

export const ServerListPagination = ({ query, setQuery, total, loading, label, mobileCentered = false }) => {
  const { t } = useTranslation();
  const pages = Math.max(1, Math.ceil(total / query.limit));
  return <div className={`flex flex-wrap items-center justify-between gap-2 text-sm text-gray-600 ${mobileCentered ? "flex-col justify-center md:flex-row md:justify-between" : ""}`}>
    <span aria-live="polite">{loading ? t("listLoading") : t("listFound", { count: total, label: t(label, { defaultValue: label }) })}</span>
    <div className={`flex items-center gap-2 ${mobileCentered ? "md:ml-auto" : "ml-auto"}`}>
      <button type="button" disabled={loading || query.page <= 1} onClick={() => setQuery(current => ({ ...current, page: current.page - 1 }))} className="rounded border px-3 py-1.5 disabled:opacity-40">{t("listPrevious")}</button>
      <span>{t("listPage", { page: query.page, pages })}</span>
      <button type="button" disabled={loading || query.page >= pages} onClick={() => setQuery(current => ({ ...current, page: current.page + 1 }))} className="rounded border px-3 py-1.5 disabled:opacity-40">{t("listNext")}</button>
    </div>
  </div>;
};

const ServerListControls = ({ query, setQuery, total, loading, filters = [], sorts, label, separatePagination = false, mobileSearch = false }) => {
  const { t } = useTranslation();
  const labelText = t(label, { defaultValue: label });
  const [open, setOpen] = useState(false);
  const [defaults] = useState(() => ({ ...query }));
  const pages = Math.max(1, Math.ceil(total / query.limit));
  useEffect(() => {
    if (!loading && query.page > pages) setQuery(current => ({ ...current, page: pages }));
  }, [loading, pages, query.page, setQuery]);
  const update = (field, value) => setQuery(current => ({ ...current, [field]: value, page: 1 }));
  const activeFilters = filters.filter(filter => query[filter.key] !== (filter.options[0]?.value ?? ""));
  const advancedActive = ["sort", "order", "limit"].filter(key => query[key] !== defaults[key]);
  const advancedControls = <>
    <label className="min-w-0 text-gray-700">{t("listSort")}<select aria-label={t("listSort")} value={query.sort} onChange={event => update("sort", event.target.value)} className="mt-1 block w-full rounded border border-gray-300 bg-white px-2 py-2">{sorts.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
    <label className="min-w-0 text-gray-700">{t("listOrder")}<select aria-label={t("listOrder")} value={query.order} onChange={event => update("order", event.target.value)} className="mt-1 block w-full rounded border border-gray-300 bg-white px-2 py-2"><option value="desc">{t("listDescending")}</option><option value="asc">{t("listAscending")}</option></select></label>
    <label className="min-w-0 text-gray-700">{t("listRows")}<select aria-label={t("listRows")} value={query.limit} onChange={event => update("limit", Number(event.target.value))} className="mt-1 block w-full rounded border border-gray-300 bg-white px-2 py-2">{[10, 20, 50, 100].map(value => <option key={value} value={value}>{value}</option>)}</select></label>
  </>;
  return (
    <div className={open || !separatePagination ? "rounded-lg border border-gray-200 bg-white p-3 text-sm shadow-sm" : "text-sm"}>
      {mobileSearch && <div className="flex w-full gap-2 md:hidden"><input type="search" aria-label={t("listSearch")} maxLength={100} value={query.search} onChange={event => update("search", event.target.value)} placeholder={t("listSearchPlaceholder", { label: labelText })} className="min-h-11 min-w-0 flex-1 rounded-md border border-gray-300 bg-white px-3" /><button type="button" aria-label={t("listShowFilters")} aria-expanded={open} onClick={() => setOpen(value => !value)} className="min-h-11 rounded-md border border-gray-300 bg-white px-3 text-gray-700"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5"><path d="M4 6h16M7 12h10M10 18h4" /></svg></button></div>}
      {mobileSearch && (activeFilters.length > 0 || advancedActive.length > 0) && <div className="mt-2 flex flex-wrap gap-2 md:hidden">
        {activeFilters.map(filter => <button type="button" key={filter.key} onClick={() => update(filter.key, filter.options[0]?.value ?? "")} aria-label={`${t("listRemoveFilter")} ${filter.label}`} className="rounded-full bg-blue-50 px-3 py-1 text-xs text-blue-800">{filter.label}: {filter.options.find(option => String(option.value) === String(query[filter.key]))?.label || query[filter.key]} ×</button>)}
        {advancedActive.map(key => <button type="button" key={key} onClick={() => update(key, defaults[key])} aria-label={`${t("listRemoveFilter")} ${t(key === "sort" ? "listSort" : key === "order" ? "listOrder" : "listRows")}`} className="rounded-full bg-blue-50 px-3 py-1 text-xs text-blue-800">{t(key === "sort" ? "listSort" : key === "order" ? "listOrder" : "listRows")}: {key === "sort" ? sorts.find(option => option.value === query.sort)?.label : key === "order" ? t(query.order === "asc" ? "listAscending" : "listDescending") : query.limit} ×</button>)}
      </div>}
      <button type="button" aria-expanded={open} onClick={() => setOpen(value => !value)} className={`${mobileSearch ? "hidden md:inline-block" : ""} rounded-md border border-gray-300 px-3 py-2 font-medium text-gray-700 hover:bg-gray-50`}>
        {t(open ? "listHideFilters" : "listShowFilters")}
      </button>
      {open && <div className={`mt-3 grid border-t pt-3 ${mobileSearch ? "grid-cols-2 gap-2 text-xs sm:grid-cols-3 md:gap-3 md:text-sm lg:grid-cols-4" : "gap-3 sm:grid-cols-2 lg:grid-cols-4"}`}>
        <label className={`${mobileSearch ? "hidden md:block" : ""} text-gray-700`}>{t("listSearch")}
          <input type="search" aria-label={t("listSearch")} maxLength={100} value={query.search} onChange={event => update("search", event.target.value)} className="mt-1 block w-full rounded border border-gray-300 px-3 py-2" placeholder={t("listSearchPlaceholder", { label: labelText })} />
        </label>
        {filters.map(filter => <label key={filter.key} className="min-w-0 text-gray-700">{filter.label}
          <select aria-label={filter.label} value={query[filter.key]} onChange={event => update(filter.key, event.target.value)} className="mt-1 block w-full rounded border border-gray-300 bg-white px-2 py-2">
            {filter.options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </label>)}
        {mobileSearch ? <><details className="col-span-full md:hidden"><summary className="cursor-pointer py-2 font-semibold text-blue-700">{t("listAdvancedFilters")}</summary><div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{advancedControls}</div></details><div className="hidden md:contents">{advancedControls}</div></> : advancedControls}
      </div>}
      {!separatePagination && <div className="mt-3 border-t pt-3"><ServerListPagination query={query} setQuery={setQuery} total={total} loading={loading} label={label} /></div>}
    </div>
  );
};

export default ServerListControls;
