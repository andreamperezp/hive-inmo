import React, { useCallback, useEffect, useState } from "react";
import styles from "@/styles/pages/hiveAnuncios.module.scss";
import { listAds, setAdPaused } from "@/services/hiveAds";
import { useToast } from "@/contexts/ToastContext";
import AdForm, { adImg } from "./AdForm";
import { SLOT_INFO } from "@/components/gestion/anuncios/PagePicker/PagePicker";

const FILTERS = [
  { key: "all", label: "Todos" },
  { key: "ending", label: "Por terminar" },
  { key: "active", label: "Activos" },
  { key: "scheduled", label: "Programados" },
  { key: "paused", label: "Pausados" },
  { key: "finished", label: "Finalizados" },
];

// Mini mapa de la página: marca en ámbar dónde va cada espacio
const MiniMap = ({ placement }) => {
  const on = (k) => (placement === k ? styles.mapOn : "");
  return (
    <div className={styles.miniMap} aria-hidden="true">
      <div>
        <i className={on("left")} />
      </div>
      <div>
        <i />
        <i className={on("feed")} />
        <i />
      </div>
      <div>
        <i className={on("right_top")} />
        <i className={on("right_bottom")} />
      </div>
    </div>
  );
};

const STATUS = {
  active: { label: "Activo", cls: "active" },
  scheduled: { label: "Programado", cls: "scheduled" },
  paused: { label: "Pausado", cls: "paused" },
  finished: { label: "Finalizado", cls: "finished" },
};

// Fecha y hora en Argentina: 23/12/26 09:00
const fmtDateTime = (d) => {
  if (!d) return "";
  const parts = new Intl.DateTimeFormat("es-AR", {
    timeZone: "America/Argentina/Buenos_Aires",
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(new Date(d));
  const g = (t) => parts.find((p) => p.type === t)?.value || "";
  return `${g("day")}/${g("month")}/${g("year")} ${g("hour")}:${g("minute")}`;
};
const endingLabel = (e) =>
  !e ? "" : e.hours ? `Termina en ${e.hours} ${e.hours === 1 ? "hora" : "horas"}` : `Termina en ${e.days} ${e.days === 1 ? "día" : "días"}`;
const fmtNum = (n) => Number(n || 0).toLocaleString("es-AR");

export default function Anuncios() {
  const { showSuccess, showError } = useToast();
  const [filter, setFilter] = useState("all");
  const [all, setAll] = useState([]);
  const [counts, setCounts] = useState({ all: 0, active: 0 });
  const [month, setMonth] = useState({ impressions: 0, clicks: 0 });
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [editing, setEditing] = useState(null); // null | "new" | anuncio
  const [extending, setExtending] = useState(false);
  const [sort, setSort] = useState(null); // null | "impressions" | "clicks"
  const [tab, setTab] = useState("paid"); // "paid" (de anunciantes) | "default" (por defecto)
  const [slots, setSlots] = useState([]);
  const [meta, setMeta] = useState({ feedEveryOptions: [3, 5, 10], endingSoonDays: 3 });
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const res = await listAds();
      setAll(res.data || []);
      setCounts(res.counts || {});
      setMonth(res.month || { impressions: 0, clicks: 0 });
      setSlots(res.slots || []);
      setMeta({ feedEveryOptions: res.feedEveryOptions || [3, 5, 10], endingSoonDays: res.endingSoonDays || 3 });
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const togglePause = async (ad) => {
    setBusyId(ad.id);
    try {
      await setAdPaused(ad.id, !ad.paused);
      showSuccess(ad.paused ? "Anuncio reactivado" : "Anuncio pausado");
      await load();
    } catch (e) {
      showError(e.message);
    } finally {
      setBusyId(null);
    }
  };

  if (editing) {
    return (
      <AdForm
        ad={editing === "new" ? null : editing}
        slots={slots}
        feedEveryOptions={meta.feedEveryOptions}
        endingSoonDays={meta.endingSoonDays}
        extend={extending}
        onCancel={() => {
          setEditing(null);
          setExtending(false);
        }}
        onSaved={async (msg) => {
          showSuccess(msg);
          setEditing(null);
          setExtending(false);
          await load();
        }}
      />
    );
  }

  const defaults = slots.map((sl) => sl.default).filter(Boolean);
  const filtered =
    filter === "all"
      ? all
      : filter === "ending"
        ? all.filter((a) => a.endingSoon)
        : all.filter((a) => a.status === filter);
  const items = sort ? [...filtered].sort((x, y) => (y[sort] || 0) - (x[sort] || 0)) : filtered;
  const goTo = (f, s = null) => {
    setTab("paid");
    setFilter(f);
    setSort(s);
  };
  const edit = (ad, ext = false) => {
    setExtending(ext);
    setEditing(ad);
  };

  return (
    <section className={styles.page}>
      <header className={styles.head}>
        <div>
          <h2 className={styles.title}>Anuncios</h2>
          <p className={styles.subtitle}>
            Anuncios de intercambio. Se prenden y apagan solos según su fecha y hora.
          </p>
        </div>
        <button type="button" className={styles.primary} onClick={() => setEditing("new")}>
          + Nuevo anuncio
        </button>
      </header>

      {counts.endingSoon > 0 && (
        <div className={styles.alert} role="status">
          ⏳
          <span>
            <b>
              {counts.endingSoon === 1
                ? `1 anuncio termina en los próximos ${meta.endingSoonDays} días.`
                : `${counts.endingSoon} anuncios terminan en los próximos ${meta.endingSoonDays} días.`}
            </b>{" "}
            Cuando terminen, su espacio vuelve al anuncio por defecto.
          </span>
          <button type="button" className={styles.link} onClick={() => goTo("ending")}>
            Ver cuáles
          </button>
        </div>
      )}

      <div className={styles.tabs} role="tablist">
        {[
          { k: "paid", t: "De anunciantes", n: counts.all || 0 },
          { k: "default", t: "Por defecto", n: defaults.length },
        ].map((t) => (
          <button
            key={t.k}
            type="button"
            role="tab"
            aria-selected={tab === t.k}
            className={`${styles.tab} ${tab === t.k ? styles.tabOn : ""}`}
            onClick={() => setTab(t.k)}
          >
            {t.t}
            <i>{t.n}</i>
          </button>
        ))}
      </div>

      {tab === "default" ? (
        <>
          <div className={styles.infoBox}>
            <span className={styles.infoIcon}>ⓘ</span>
            <div>
              <b>Qué son los anuncios por defecto</b>
              Son los anuncios de hive que ocupan cada espacio cuando no hay un anunciante activo. Así ningún espacio queda vacío.
              <ul>
                <li>Hay uno por espacio y siempre están disponibles: no tienen fechas.</li>
                <li>Se pueden cambiar, pero no pausar ni eliminar.</li>
              </ul>
            </div>
          </div>
          <div className={styles.defGrid}>
            {slots.map((sl) => {
              const d = sl.default;
              if (!d) return null;
              const paid = sl.active.length;
              return (
                <article key={sl.placement} className={styles.defCard}>
                  <div className={styles.defPreview}>
                    <img className={styles[`prev_${sl.placement}`]} src={adImg(d.imageUrl)} alt="" />
                  </div>
                  <div className={styles.defBody}>
                    <div className={styles.defWhere}>
                      <span>{sl.placement === "feed" ? `Feed · cada ${sl.feedEvery} publicaciones` : SLOT_INFO[sl.placement]?.name}</span>
                      <MiniMap placement={sl.placement} />
                    </div>
                    <h3>{d.title}</h3>
                    {paid ? (
                      <span className={`${styles.defState} ${styles.defHidden}`}>
                        Oculto: {paid === 1 ? "hay 1 anunciante activo" : `hay ${paid} anunciantes activos`}
                      </span>
                    ) : (
                      <span className={`${styles.defState} ${styles.defShown}`}>Se está mostrando ahora</span>
                    )}
                    <div className={styles.defStats}>
                      <span>
                        <b>{fmtNum(d.impressions)}</b>vistas
                      </span>
                      <span>
                        <b>{fmtNum(d.clicks)}</b>clics
                      </span>
                      <span>
                        <b>{sl.size}</b>imagen
                      </span>
                    </div>
                    <div className={styles.defFoot}>
                      <button type="button" className={styles.secondary} onClick={() => edit(d)}>
                        Cambiar anuncio
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      ) : (
      <>
      {/* Cada número es un acceso directo a la lista filtrada u ordenada */}
      <div className={styles.kpis}>
        {[
          { key: "active", label: "Activos ahora", value: counts.active, go: () => goTo("active") },
          { key: "ending", label: "Por terminar", value: counts.endingSoon, go: () => goTo("ending") },
          { key: "views", label: "Vistas este mes", value: month.impressions, go: () => goTo("all", "impressions") },
          { key: "clicks", label: "Clics este mes", value: month.clicks, go: () => goTo("all", "clicks") },
        ].map((k) => (
          <button
            key={k.key}
            type="button"
            className={`${styles.kpi} ${styles.kpiLink} ${
              (k.key === "active" && filter === "active") ||
              (k.key === "ending" && filter === "ending") ||
              (k.key === "views" && sort === "impressions") ||
              (k.key === "clicks" && sort === "clicks")
                ? styles.kpiOn
                : ""
            }`}
            onClick={k.go}
          >
            <small>{k.label}</small>
            <div>{fmtNum(k.value)}</div>
            <span className={styles.kpiGo}>{k.key === "views" || k.key === "clicks" ? "Ordenar →" : "Ver →"}</span>
          </button>
        ))}
      </div>

      <div className={styles.chips}>
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            className={`${styles.chip} ${filter === f.key ? styles.chipOn : ""}`}
            onClick={() => goTo(f.key)}
          >
            {f.label}
            {filter === f.key ? ` · ${f.key === "all" ? counts.all || 0 : f.key === "ending" ? counts.endingSoon || 0 : counts[f.key] || 0}` : ""}
          </button>
        ))}
      </div>

      {loading ? (
        <div className={styles.empty}>Cargando anuncios…</div>
      ) : failed ? (
        <div className={styles.empty}>
          No pudimos traer los anuncios.{" "}
          <button type="button" className={styles.link} onClick={load}>
            Reintentar
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className={styles.empty}>
          {filter === "all" ? "Todavía no hay anuncios. Creá el primero con “Nuevo anuncio”." : filter === "ending" ? "Ningún anuncio termina en los próximos días." : "No hay anuncios en este estado."}
        </div>
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th />
                <th>Anuncio</th>
                <th>Espacio</th>
                <th>Inicio</th>
                <th>Fin</th>
                <th>Estado</th>
                <th>Vistas</th>
                <th>Clics</th>
                <th>% clics</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {items.map((ad) => {
                const st = STATUS[ad.status] || STATUS.active;
                return (
                  <tr key={ad.id}>
                    <td>
                      <img className={styles.thumb} src={adImg(ad.imageUrl)} alt="" />
                    </td>
                    <td>
                      <b>{ad.title}</b>
                      <div className={styles.muted}>{ad.advertiser}</div>
                    </td>
                    <td className={styles.muted}>{SLOT_INFO[ad.placement]?.short || ad.placement}</td>
                    <td className={styles.mono}>{fmtDateTime(ad.startsAt) || "—"}</td>
                    <td className={styles.mono}>{ad.isDefault ? "Siempre" : fmtDateTime(ad.endsAt)}</td>
                    <td>
                      {ad.isDefault ? (
                        <span className={`${styles.status} ${styles.finished}`}>Por defecto</span>
                      ) : ad.endingSoon ? (
                        <span className={`${styles.status} ${styles.ending}`}>{endingLabel(ad.endingSoon)}</span>
                      ) : (
                        <span className={`${styles.status} ${styles[st.cls]}`}>{st.label}</span>
                      )}
                    </td>
                    <td className={styles.mono}>{fmtNum(ad.impressions)}</td>
                    <td className={styles.mono}>{fmtNum(ad.clicks)}</td>
                    <td className={styles.mono}>{ad.ctr === null ? "—" : `${String(ad.ctr).replace(".", ",")}%`}</td>
                    <td className={styles.actions}>
                      <button type="button" className={styles.link} onClick={() => edit(ad)}>
                        {ad.isDefault ? "Cambiar" : "Editar"}
                      </button>
                      {!ad.isDefault && (ad.endingSoon || ad.status === "finished") && (
                        <button type="button" className={styles.link} onClick={() => edit(ad, true)}>
                          Extender
                        </button>
                      )}
                      {!ad.isDefault && ad.status !== "finished" && !ad.endingSoon && (
                        <button
                          type="button"
                          className={styles.link}
                          disabled={busyId === ad.id}
                          onClick={() => togglePause(ad)}
                        >
                          {ad.paused ? "Reactivar" : "Pausar"}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      </>
      )}
    </section>
  );
}
