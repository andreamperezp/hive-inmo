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

  const items =
    filter === "all" ? all : filter === "ending" ? all.filter((a) => a.endingSoon) : all.filter((a) => a.status === filter);
  const edit = (ad, ext = false) => {
    setExtending(ext);
    setEditing(ad);
  };

  return (
    <section className={styles.page}>
      <header className={styles.head}>
        <div>
          <h2 className={styles.title}>anuncios</h2>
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
          <button type="button" className={styles.link} onClick={() => setFilter("ending")}>
            Ver cuáles
          </button>
        </div>
      )}

      {slots.length > 0 && (
        <>
          <h3 className={styles.sectionTitle}>espacios</h3>
          <div className={styles.slots}>
            {slots.map((sl) => {
              const first = sl.active[0];
              const ending = sl.active.find((a) => a.endingSoon);
              return (
                <div key={sl.placement} className={styles.slotCard}>
                  <small>{sl.placement === "feed" ? `Feed · cada ${sl.feedEvery} publicaciones` : SLOT_INFO[sl.placement]?.name}</small>
                  <b>{sl.size}</b>
                  <div className={styles.slotNow}>
                    <img src={adImg(first?.imageUrl || sl.default?.imageUrl)} alt="" />
                    <span>
                      {sl.active.length > 1
                        ? `${sl.active.length} activos, rotan`
                        : first
                          ? `${first.advertiser} · hasta ${fmtDateTime(first.endsAt)}`
                          : `${sl.default?.title || "Anuncio de hive"} (por defecto)`}
                    </span>
                  </div>
                  {ending && <span className={`${styles.status} ${styles.ending}`}>{endingLabel(ending.endingSoon)}</span>}
                  <div className={styles.slotDef}>
                    Por defecto: <u>{sl.default?.title || "—"}</u> ·{" "}
                    {sl.default && (
                      <button type="button" className={styles.link} onClick={() => edit(sl.default)}>
                        Cambiar
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <h3 className={styles.sectionTitle}>todos los anuncios</h3>
        </>
      )}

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
          {filter === "all" ? "Todavía no hay anuncios. Creá el primero con “Nuevo anuncio”." : "No hay anuncios en este estado."}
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
                    <td className={styles.mono}>{fmtDateTime(ad.startsAt)}</td>
                    <td className={styles.mono}>{fmtDateTime(ad.endsAt)}</td>
                    <td>
                      {ad.endingSoon ? (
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
                        Editar
                      </button>
                      {(ad.endingSoon || ad.status === "finished") && (
                        <button type="button" className={styles.link} onClick={() => edit(ad, true)}>
                          Extender
                        </button>
                      )}
                      {ad.status !== "finished" && !ad.endingSoon && (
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
