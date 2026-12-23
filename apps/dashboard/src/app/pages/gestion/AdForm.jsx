import React, { useMemo, useRef, useState } from "react";
import styles from "@/styles/pages/hiveAnuncios.module.scss";
import { createAd, updateAd, deleteAd } from "@/services/hiveAds";
import { useToast } from "@/contexts/ToastContext";
import { getAppUrl } from "@/utils/appUrl";
import PagePicker, { SLOT_INFO } from "@/components/gestion/anuncios/PagePicker/PagePicker";

const MAX_MB = 10;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

const DAY = 24 * 60 * 60 * 1000;
// Fecha y hora para <input type="datetime-local"> (hora de esta computadora)
const toLocalInput = (date) => {
  if (!date) return "";
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return "";
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};
const startOfNextHour = () => {
  const d = new Date();
  d.setMinutes(0, 0, 0);
  d.setHours(d.getHours() + 1);
  return d;
};
const endOfDayIn = (from, days) => {
  const d = new Date(from.getTime() + days * DAY);
  d.setHours(23, 59, 0, 0);
  return d;
};
// Cuánto tiempo va a estar activo, en palabras
const durationText = (a, b) => {
  const ms = new Date(b) - new Date(a);
  if (!(ms > 0)) return "";
  const totalHours = Math.round(ms / (60 * 60 * 1000));
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  const parts = [];
  if (days) parts.push(`${days} ${days === 1 ? "día" : "días"}`);
  if (hours) parts.push(`${hours} ${hours === 1 ? "hora" : "horas"}`);
  return parts.join(" y ") || "menos de 1 hora";
};
// Las imágenes por defecto viven en la web de hive
export const adImg = (url) => (url && url.startsWith("/") ? `${getAppUrl()}${url}` : url);
const domainOf = (url) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
};
const Field = ({ label, error, children, hint }) => (
  <label className={styles.field}>
    <span className={styles.label}>{label}</span>
    {children}
    {hint && !error && <small className={styles.hint}>{hint}</small>}
    {error && <small className={styles.error}>{error}</small>}
  </label>
);

export default function AdForm({ ad, slots = [], feedEveryOptions = [3, 5, 10], endingSoonDays = 3, extend = false, onCancel, onSaved }) {
  const { showError } = useToast();
  const isEdit = !!ad;
  const isDefault = !!ad?.isDefault;
  const feedSlot = slots.find((sl) => sl.placement === "feed");
  const [form, setForm] = useState(() => ({
    placement: ad?.placement || "feed",
    feedEvery: feedSlot?.feedEvery || 5,
    advertiser: ad?.advertiser || "",
    linkUrl: ad?.linkUrl || "",
    body: ad?.body || "",
    title: ad?.title || "",
    ctaText: ad?.ctaText || "Ver más",
    startsAt: toLocalInput(ad?.startsAt || startOfNextHour()),
    // "Extender": propone 7 días más desde el fin actual (o desde hoy si ya terminó)
    endsAt: toLocalInput(
      extend && ad?.endsAt
        ? endOfDayIn(new Date(Math.max(new Date(ad.endsAt).getTime(), Date.now())), 7)
        : ad?.endsAt || endOfDayIn(startOfNextHour(), 30)
    ),
  }));
  const [image, setImage] = useState(null); // data URL nueva
  const [imageName, setImageName] = useState("");
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [device, setDevice] = useState("desktop");
  const fileRef = useRef(null);

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setErrors((er) => ({ ...er, [k]: undefined }));
  };

  const pickFile = (file) => {
    if (!file) return;
    if (!TYPES.includes(file.type)) {
      setErrors((er) => ({ ...er, image: "Usá una imagen JPG, PNG o WEBP" }));
      return;
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      setErrors((er) => ({ ...er, image: `La imagen pesa más de ${MAX_MB} MB` }));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setImage(reader.result);
      setImageName(file.name);
      setErrors((er) => ({ ...er, image: undefined }));
    };
    reader.readAsDataURL(file);
  };

  const validate = () => {
    const er = {};
    if (!form.advertiser.trim()) er.advertiser = "Requerido";
    if (!form.title.trim()) er.title = "Requerido";
    if (form.placement === "feed" && !form.body.trim()) er.body = "Requerido";
    if (!/^https?:\/\/\S+\.\S+/.test(form.linkUrl.trim())) er.linkUrl = "Tiene que empezar con http:// o https://";
    if (!isDefault) {
      if (!form.startsAt) er.startsAt = "Requerido";
      if (!form.endsAt) er.endsAt = "Requerido";
      const a = new Date(form.startsAt);
      const b = new Date(form.endsAt);
      if (form.startsAt && form.endsAt && b <= a) er.endsAt = "Tiene que ser posterior al inicio";
      else if (form.endsAt && b <= new Date()) er.endsAt = "Tiene que ser una fecha y hora futura";
    }
    if (!isEdit && !image) er.image = "Requerida";
    return er;
  };

  const submit = async (e) => {
    e.preventDefault();
    const er = validate();
    setErrors(er);
    if (Object.keys(er).length) return;
    setSaving(true);
    try {
      const { startsAt, endsAt, feedEvery, ...rest } = form;
      const payload = {
        ...rest,
        ...(isDefault
          ? form.placement === "feed"
            ? { feedEvery }
            : {}
          : { startsAt: new Date(startsAt).toISOString(), endsAt: new Date(endsAt).toISOString() }),
        ...(image ? { image } : {}),
      };
      if (isEdit) await updateAd(ad.id, payload);
      else await createAd(payload);
      onSaved(isDefault ? "Anuncio por defecto actualizado" : isEdit ? "Cambios guardados" : "Anuncio creado");
    } catch (err) {
      if (err.fields) setErrors(err.fields);
      showError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    setSaving(true);
    try {
      await deleteAd(ad.id);
      onSaved("Anuncio eliminado");
    } catch (err) {
      showError(err.message);
      setSaving(false);
    }
  };

  const preview = useMemo(
    () => ({
      ...form,
      imageUrl: image || adImg(ad?.imageUrl) || "",
      domain: domainOf(form.linkUrl),
    }),
    [form, image, ad]
  );

  return (
    <section className={styles.page}>
      <header className={styles.head}>
        <div>
          <h2 className={styles.title}>
            {isDefault ? "anuncio por defecto" : extend ? "extender anuncio" : isEdit ? "editar anuncio" : "nuevo anuncio"}
          </h2>
          <p className={styles.subtitle}>
            {isDefault
              ? `Se muestra en “${SLOT_INFO[form.placement]?.name}” cuando no hay otro anuncio vigente. Se puede cambiar, no eliminar.`
              : "Elegí el lugar en la página de la derecha y completá los datos."}
          </p>
        </div>
      </header>

      <div className={styles.formGrid}>
        <form className={styles.formCard} onSubmit={submit} noValidate>
          <div className={styles.two}>
            <Field label="Anunciante*" error={errors.advertiser}>
              <input className={styles.input} value={form.advertiser} onChange={set("advertiser")} maxLength={120} placeholder="Ej.: Escribanía Ruiz" />
            </Field>
            <Field label="Link del botón*" error={errors.linkUrl}>
              <input className={styles.input} value={form.linkUrl} onChange={set("linkUrl")} placeholder="https://" />
            </Field>
          </div>

          {form.placement === "feed" && (
            <Field label="Texto de la publicación*" error={errors.body} hint={`${form.body.length}/600`}>
              <textarea className={`${styles.input} ${styles.textarea}`} value={form.body} onChange={set("body")} maxLength={600} placeholder="Qué ofrece el anunciante" />
            </Field>
          )}

          <div className={styles.two}>
            <Field label="Título*" error={errors.title}>
              <input className={styles.input} value={form.title} onChange={set("title")} maxLength={120} placeholder="Ej.: Escrituras en 15 días" />
            </Field>
            {form.placement === "feed" && (
              <Field label="Texto del botón" error={errors.ctaText}>
                <input className={styles.input} value={form.ctaText} onChange={set("ctaText")} maxLength={40} placeholder="Ver más" />
              </Field>
            )}
          </div>

          <Field label={isEdit ? "Imagen (subí otra para reemplazarla)" : "Imagen*"} error={errors.image}>
            <div
              className={styles.upload}
              role="button"
              tabIndex={0}
              onClick={() => fileRef.current?.click()}
              onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && fileRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                pickFile(e.dataTransfer.files?.[0]);
              }}
            >
              📷 Arrastrá o elegí una imagen · JPG, PNG o WEBP ·{" "}
              {SLOT_INFO[form.placement]?.imageHint}
              {imageName && <b className={styles.fileName}>{imageName} ✓</b>}
            </div>
            <input ref={fileRef} type="file" accept={TYPES.join(",")} hidden onChange={(e) => pickFile(e.target.files?.[0])} />
          </Field>

          {isDefault ? (
            form.placement === "feed" && (
              <Field label="En el feed, un anuncio cada">
                <div className={styles.chips}>
                  {feedEveryOptions.map((n) => (
                    <button
                      key={n}
                      type="button"
                      className={`${styles.chip} ${Number(form.feedEvery) === n ? styles.chipOn : ""}`}
                      onClick={() => setForm((f) => ({ ...f, feedEvery: n }))}
                    >
                      {n} publicaciones
                    </button>
                  ))}
                </div>
              </Field>
            )
          ) : (
            <>
              <div className={styles.two}>
                <Field label="Inicio*" error={errors.startsAt}>
                  <input type="datetime-local" className={`${styles.input} ${styles.mono}`} value={form.startsAt} onChange={set("startsAt")} />
                </Field>
                <Field label="Fin*" error={errors.endsAt} hint={extend ? "Sumamos 7 días. Ajustalo si querés." : undefined}>
                  <input type="datetime-local" className={`${styles.input} ${styles.mono}`} value={form.endsAt} min={form.startsAt} onChange={set("endsAt")} autoFocus={extend} />
                </Field>
              </div>
              {durationText(form.startsAt, form.endsAt) && (
                <p className={styles.durHint}>
                  Activo {durationText(form.startsAt, form.endsAt)}. Te avisamos {endingSoonDays} días antes de que termine.
                </p>
              )}
              <div className={styles.defBox}>
                <b>Cuando termine</b>
                <span>
                  El espacio vuelve solo a su anuncio por defecto:{" "}
                  <u>{slots.find((sl) => sl.placement === form.placement)?.default?.title || "anuncio de hive"}</u>
                </span>
              </div>
            </>
          )}

          <div className={styles.formFoot}>
            {isEdit && !isDefault && (
              <button type="button" className={styles.danger} onClick={() => setConfirmDelete(true)} disabled={saving}>
                Eliminar
              </button>
            )}
            <span className={styles.spacer} />
            <button type="button" className={styles.secondary} onClick={onCancel} disabled={saving}>
              Cancelar
            </button>
            <button type="submit" className={styles.primary} disabled={saving}>
              {saving ? "Guardando…" : isEdit ? "Guardar cambios" : "Guardar anuncio"}
            </button>
          </div>
        </form>

        <aside className={styles.preview}>
          <div className={styles.pickHead}>
            <div>
              <h3 className={styles.previewTitle}>{isDefault ? "dónde se muestra" : "¿dónde se muestra?"}</h3>
              {!isDefault && <small className={styles.muted}>Tocá un espacio de la página para elegirlo.</small>}
            </div>
            <div className={styles.previewTabs}>
              {[
                { k: "desktop", t: "Computadora" },
                { k: "mobile", t: "Celular" },
              ].map((t) => (
                <button
                  key={t.k}
                  type="button"
                  className={`${styles.chip} ${device === t.k ? styles.chipOn : ""}`}
                  onClick={() => setDevice(t.k)}
                >
                  {t.t}
                </button>
              ))}
            </div>
          </div>
          <PagePicker
            device={device}
            placement={form.placement}
            locked={isDefault}
            ad={preview}
            feedEvery={isDefault && form.placement === "feed" ? form.feedEvery : feedSlot?.feedEvery || 5}
            onPick={(k) => {
              setForm((f) => ({ ...f, placement: k }));
              setErrors((er) => ({ ...er, placement: undefined, body: undefined }));
            }}
          />
          {!isDefault && (() => {
            const others = (slots.find((sl) => sl.placement === form.placement)?.active || []).filter((x) => x.id !== ad?.id);
            return others.length > 0 ? (
              <p className={styles.hint}>
                Ya {others.length === 1 ? "hay 1 anuncio activo" : `hay ${others.length} anuncios activos`} en este espacio: van rotando.
              </p>
            ) : null;
          })()}
          {errors.placement && <small className={styles.error}>{errors.placement}</small>}
        </aside>
      </div>

      {confirmDelete && (
        <div className={styles.overlay} role="dialog" aria-modal="true">
          <div className={styles.dialog}>
            <h3>¿Eliminar este anuncio?</h3>
            <p>Se borra junto con sus vistas y clics. No se puede deshacer.</p>
            <div className={styles.formFoot}>
              <span className={styles.spacer} />
              <button type="button" className={styles.secondary} onClick={() => setConfirmDelete(false)} disabled={saving}>
                Cancelar
              </button>
              <button type="button" className={styles.dangerSolid} onClick={remove} disabled={saving}>
                Eliminar anuncio
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
