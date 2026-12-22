import React, { useCallback, useEffect, useState } from "react";
import styles from "@/styles/pages/hiveAnuncios.module.scss";
import { listAds, setAdPaused } from "@/services/hiveAds";
import { useToast } from "@/contexts/ToastContext";
import AdForm from "./AdForm";

const FILTERS = [
  { key: "all", label: "Todos" },
  { key: "active", label: "Activos" },
  { key: "scheduled", label: "Programados" },
  { key: "paused", label: "Pausados" },
  { key: "finished", label: "Finalizados" },
];

const STATUS = {
  active: { label: "Activo", cls: "active" },
  scheduled: { label: "Programado", cls: "scheduled" },
  paused: { label: "Pausado", cls: "paused" },
  finished: { label: "Finalizado", cls: "finished" },
};

const PLACEMENT = { feed: "En el feed", sidebar: "Banner lateral" };

const fmtDay = (d) => (d ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(2, 4)}` : "");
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
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const res = await listAds();
      setAll(res.data || []);
      setCounts(res.counts || {});
      setMonth(res.month || { impressions: 0, clicks: 0 });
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
        onCancel={() => setEditing(null)}
        onSaved={async (msg) => {
          showSuccess(msg);
          setEditing(null);
          await load();
        }}
      />
    );
  }

  const items = filter === "all" ? all : all.filter((a) => a.status === filter);

  return (
    <section className={styles.page}>
      <header className={styles.head}>
        <div>
          <h2 className={styles.title}>anuncios</h2>
          <p className={styles.subtitle}>
            Cargá los anuncios de intercambio. Se muestran solos entre la fecha de inicio y la de fin.
          </p>
        </div>
        <button type="button" className={styles.primary} onClick={() => setEditing("new")}>
          + Nuevo anuncio
        </button>
      </header>

      <div className={styles.kpis}>
        <div className={styles.kpi}>
          <small>Activos ahora</small>
          <div>{fmtNum(counts.active)}</div>
        </div>
        <div className={styles.kpi}>
          <small>Vistas este mes</small>
          <div>{fmtNum(month.impressions)}</div>
        </div>
        <div className={styles.kpi}>
          <small>Clics este mes</small>
          <div>{fmtNum(month.clicks)}</div>
        </div>
      </div>

      <div className={styles.chips}>
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            className={`${styles.chip} ${filter === f.key ? styles.chipOn : ""}`}
            onClick={() => setFilter(f.key)}
          >
            {f.label}
            {filter === f.key ? ` · ${f.key === "all" ? counts.all || 0 : counts[f.key] || 0}` : ""}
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
          {filter === "all" ? "Todavía no hay anuncios. Creá el primero con “Nuevo anuncio”." : "No hay anuncios en este estado."}
        </div>
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th />
                <th>Anuncio</th>
                <th>Ubicación</th>
                <th>Fechas</th>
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
                      <img className={styles.thumb} src={ad.imageUrl} alt="" />
                    </td>
                    <td>
                      <b>{ad.title}</b>
                      <div className={styles.muted}>{ad.advertiser}</div>
                    </td>
                    <td className={styles.muted}>{PLACEMENT[ad.placement]}</td>
                    <td className={styles.mono}>
                      {fmtDay(ad.startsAt)} → {fmtDay(ad.endsAt)}
                    </td>
                    <td>
                      <span className={`${styles.status} ${styles[st.cls]}`}>{st.label}</span>
                    </td>
                    <td className={styles.mono}>{fmtNum(ad.impressions)}</td>
                    <td className={styles.mono}>{fmtNum(ad.clicks)}</td>
                    <td className={styles.mono}>{ad.ctr === null ? "—" : `${String(ad.ctr).replace(".", ",")}%`}</td>
                    <td className={styles.actions}>
                      <button type="button" className={styles.link} onClick={() => setEditing(ad)}>
                        Editar
                      </button>
                      {ad.status !== "finished" && (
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
    </section>
  );
}
