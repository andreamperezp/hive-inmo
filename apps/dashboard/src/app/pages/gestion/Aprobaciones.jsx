import React, { useCallback, useEffect, useState } from "react";
import styles from "@/styles/pages/aprobaciones.module.scss";
import { getAccountsForReview, reviewAccount } from "@/services/accountReview";
import { useToast } from "@/contexts/ToastContext";

const TABS = [
  { key: "pending", label: "Pendientes" },
  { key: "approved", label: "Aprobadas" },
  { key: "rejected", label: "Rechazadas" },
];

const formatDate = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  return d.toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit", year: "numeric" });
};

const LicenseInfo = ({ item }) => {
  if (item.accountType === "inmobiliaria") {
    return (
      <p className={styles.kv}>
        <b>Martillero</b> {item.broker || "—"}
        {item.license && (
          <>
            {" · "}Matrícula {item.license.number} · {item.license.college} · {item.license.province}, {item.license.city}
          </>
        )}
      </p>
    );
  }
  if (item.license) {
    return (
      <p className={styles.kv}>
        <b>Matrícula</b> {item.license.number} · {item.license.college} · {item.license.province}, {item.license.city}
      </p>
    );
  }
  return (
    <p className={styles.kv}>
      <b>Sin matrícula</b> (no la requiere su ocupación)
    </p>
  );
};

export default function Aprobaciones() {
  const { showSuccess, showError } = useToast();
  const [status, setStatus] = useState("pending");
  const [items, setItems] = useState([]);
  const [counts, setCounts] = useState({ pending: 0, approved: 0, rejected: 0 });
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [rejecting, setRejecting] = useState(null); // item a rechazar
  const [reason, setReason] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const res = await getAccountsForReview({ status });
      setItems(res.data || []);
      setCounts(res.counts || { pending: 0, approved: 0, rejected: 0 });
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    load();
  }, [load]);

  const decide = async (item, decision, why) => {
    setBusyId(item.id);
    try {
      await reviewAccount(item.id, decision, why);
      setItems((prev) => prev.filter((i) => i.id !== item.id));
      setCounts((c) => ({
        ...c,
        [status]: Math.max(0, (c[status] || 0) - 1),
        [decision === "approve" ? "approved" : "rejected"]: (c[decision === "approve" ? "approved" : "rejected"] || 0) + 1,
      }));
      showSuccess?.(decision === "approve" ? `Aprobaste a ${item.name}` : `Rechazaste a ${item.name}`);
    } catch (e) {
      showError?.(e.message);
    } finally {
      setBusyId(null);
      setRejecting(null);
      setReason("");
    }
  };

  return (
    <section className={styles.page}>
      <h1 className={styles.title}>aprobación de cuentas</h1>
      <p className={styles.subtitle}>
        Revisá los datos y la matrícula antes de aprobar. Al aprobar, la cuenta
        queda habilitada y recibe la insignia de verificada.
      </p>

      <div className={styles.chips} role="tablist">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={status === t.key}
            className={`${styles.chip} ${status === t.key ? styles.chipOn : ""}`}
            onClick={() => setStatus(t.key)}
          >
            {t.label}
            {t.key === "pending" ? ` · ${counts.pending}` : ""}
          </button>
        ))}
      </div>

      {loading && <p className={styles.empty}>Cargando solicitudes…</p>}
      {!loading && failed && (
        <div className={styles.empty}>
          No pudimos traer las solicitudes.{" "}
          <button type="button" className={styles.link} onClick={load}>
            Reintentar
          </button>
        </div>
      )}
      {!loading && !failed && items.length === 0 && (
        <p className={styles.empty}>
          {status === "pending" ? "No hay cuentas esperando aprobación." : "Todavía no hay cuentas en esta lista."}
        </p>
      )}

      {!loading &&
        !failed &&
        items.map((item) => (
          <article key={item.id} className={styles.row}>
            <div>
              <h2 className={styles.name}>{item.name}</h2>
              <p className={styles.kv}>
                {item.accountType === "inmobiliaria" ? "Inmobiliaria" : `Persona · ${item.occupation || "Sin ocupación"}`}
                {item.company ? ` · ${item.company}` : ""}
                <br />
                {item.email} · {formatDate(item.createdAt)}
                {item.phone ? ` · ${item.phone}` : ""}
              </p>
            </div>
            <div>
              <LicenseInfo item={item} />
              {item.status === "rejected" && item.rejectionReason && (
                <p className={styles.kv}><b>Motivo</b> {item.rejectionReason}</p>
              )}
            </div>
            <div className={styles.actions}>
              {item.status !== "rejected" && (
                <button
                  type="button"
                  className={styles.reject}
                  disabled={busyId === item.id}
                  onClick={() => setRejecting(item)}
                >
                  Rechazar
                </button>
              )}
              {item.status !== "approved" && (
                <button
                  type="button"
                  className={styles.approve}
                  disabled={busyId === item.id}
                  onClick={() => decide(item, "approve")}
                >
                  {busyId === item.id ? "Guardando…" : "Aprobar"}
                </button>
              )}
            </div>
          </article>
        ))}

      {rejecting && (
        <div className={styles.overlay} onClick={() => setRejecting(null)}>
          <div
            className={styles.dialog}
            role="dialog"
            aria-modal="true"
            aria-labelledby="reject-title"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="reject-title" className={styles.name}>
              Rechazar a {rejecting.name}
            </h2>
            <p className={styles.kv}>
              Le mandamos un mail avisándole. Si escribís un motivo, lo incluimos.
            </p>
            <textarea
              className={styles.textarea}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Ej.: no pudimos validar la matrícula"
              maxLength={1000}
              rows={4}
            />
            <div className={styles.actions}>
              <button type="button" className={styles.reject} onClick={() => setRejecting(null)}>
                Cancelar
              </button>
              <button
                type="button"
                className={styles.confirmReject}
                disabled={busyId === rejecting.id}
                onClick={() => decide(rejecting, "reject", reason.trim() || null)}
              >
                Rechazar cuenta
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
