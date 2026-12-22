import React, { useMemo, useRef, useState } from "react";
import styles from "@/styles/pages/hiveAnuncios.module.scss";
import { createAd, updateAd, deleteAd } from "@/services/hiveAds";
import { useToast } from "@/contexts/ToastContext";

const MAX_MB = 10;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

const todayISO = () => new Date().toISOString().slice(0, 10);
const plusDays = (iso, n) => {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};
const domainOf = (url) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
};
const initials = (name = "") =>
  name
    .split(/\s+/)
    .filter((w) => w && !/^(de|del|la|las|los|el|y|e)$/i.test(w))
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("") || "AD";

const Field = ({ label, error, children, hint }) => (
  <label className={styles.field}>
    <span className={styles.label}>{label}</span>
    {children}
    {hint && !error && <small className={styles.hint}>{hint}</small>}
    {error && <small className={styles.error}>{error}</small>}
  </label>
);

export default function AdForm({ ad, onCancel, onSaved }) {
  const { showError } = useToast();
  const isEdit = !!ad;
  const [form, setForm] = useState(() => ({
    placement: ad?.placement || "feed",
    advertiser: ad?.advertiser || "",
    linkUrl: ad?.linkUrl || "",
    body: ad?.body || "",
    title: ad?.title || "",
    ctaText: ad?.ctaText || "Ver más",
    startsAt: ad?.startsAt || todayISO(),
    endsAt: ad?.endsAt || plusDays(todayISO(), 30),
  }));
  const [image, setImage] = useState(null); // data URL nueva
  const [imageName, setImageName] = useState("");
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [previewTab, setPreviewTab] = useState("desktop");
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
    if (!form.startsAt) er.startsAt = "Requerido";
    if (!form.endsAt) er.endsAt = "Requerido";
    if (form.startsAt && form.endsAt && form.endsAt < form.startsAt) er.endsAt = "Tiene que ser igual o posterior al inicio";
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
      const payload = { ...form, ...(image ? { image } : {}) };
      if (isEdit) await updateAd(ad.id, payload);
      else await createAd(payload);
      onSaved(isEdit ? "Cambios guardados" : "Anuncio creado");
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
      imageUrl: image || ad?.imageUrl || "",
      domain: domainOf(form.linkUrl),
    }),
    [form, image, ad]
  );

  return (
    <section className={styles.page}>
      <header className={styles.head}>
        <div>
          <h2 className={styles.title}>{isEdit ? "editar anuncio" : "nuevo anuncio"}</h2>
          <p className={styles.subtitle}>Completá los datos. A la derecha ves cómo lo van a ver los usuarios.</p>
        </div>
      </header>

      <div className={styles.formGrid}>
        <form className={styles.formCard} onSubmit={submit} noValidate>
          <span className={styles.label}>¿Dónde se muestra?</span>
          <div className={styles.segment}>
            {[
              { k: "feed", t: "En el feed", d: "Como una publicación, cada 5 posteos" },
              { k: "sidebar", t: "Banner lateral", d: "Columna derecha, solo en computadora" },
            ].map((o) => (
              <button
                key={o.k}
                type="button"
                className={`${styles.segOption} ${form.placement === o.k ? styles.segOn : ""}`}
                onClick={() => setForm((f) => ({ ...f, placement: o.k }))}
              >
                <b>{o.t}</b>
                <small>{o.d}</small>
              </button>
            ))}
          </div>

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
              {form.placement === "feed" ? "horizontal (1200 × 660 recomendado)" : "cuadrada (600 × 600 recomendado)"}
              {imageName && <b className={styles.fileName}>{imageName} ✓</b>}
            </div>
            <input ref={fileRef} type="file" accept={TYPES.join(",")} hidden onChange={(e) => pickFile(e.target.files?.[0])} />
          </Field>

          <div className={styles.two}>
            <Field label="Fecha de inicio*" error={errors.startsAt}>
              <input type="date" className={`${styles.input} ${styles.mono}`} value={form.startsAt} onChange={set("startsAt")} />
            </Field>
            <Field label="Fecha de fin*" error={errors.endsAt}>
              <input type="date" className={`${styles.input} ${styles.mono}`} value={form.endsAt} min={form.startsAt} onChange={set("endsAt")} />
            </Field>
          </div>

          <div className={styles.formFoot}>
            {isEdit && (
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
          <h3 className={styles.previewTitle}>vista previa</h3>
          {form.placement === "feed" ? (
            <>
              <div className={styles.previewTabs}>
                {[
                  { k: "desktop", t: "Computadora" },
                  { k: "mobile", t: "Celular" },
                ].map((t) => (
                  <button
                    key={t.k}
                    type="button"
                    className={`${styles.chip} ${previewTab === t.k ? styles.chipOn : ""}`}
                    onClick={() => setPreviewTab(t.k)}
                  >
                    {t.t}
                  </button>
                ))}
              </div>
              <div className={previewTab === "mobile" ? styles.phone : ""}>
                <article className={styles.spCard}>
                  <div className={styles.spHead}>
                    <div className={styles.spAvatar}>{initials(preview.advertiser)}</div>
                    <div>
                      <div className={styles.spName}>{preview.advertiser || "Anunciante"}</div>
                      <div className={styles.spTag}>
                        <i />
                        Publicidad
                      </div>
                    </div>
                  </div>
                  <p className={styles.spBody}>{preview.body || "Texto de la publicación"}</p>
                  <div className={styles.spMedia}>
                    {preview.imageUrl ? <img src={preview.imageUrl} alt="" /> : <div className={styles.spPlaceholder}>Imagen del anuncio</div>}
                  </div>
                  <div className={styles.spCta}>
                    <div>
                      <b>{preview.title || "Título"}</b>
                      {preview.domain && <small>{preview.domain}</small>}
                    </div>
                    <span>{preview.ctaText || "Ver más"}</span>
                  </div>
                </article>
              </div>
            </>
          ) : (
            <div className={styles.sbWrap}>
              <div className={styles.sbLabel}>Publicidad</div>
              <div className={styles.sbCard}>
                {preview.imageUrl ? <img src={preview.imageUrl} alt="" /> : <div className={styles.sbPlaceholder}>Imagen del anuncio</div>}
                <div className={styles.sbText}>
                  <b>{preview.title || "Título"}</b>
                  <span>{preview.advertiser || "Anunciante"}</span>
                </div>
              </div>
            </div>
          )}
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
