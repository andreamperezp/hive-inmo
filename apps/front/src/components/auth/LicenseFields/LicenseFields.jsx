import { Input, Select } from "@/components";
import { PROVINCE_OPTIONS } from "@/constants/personForm";
import { LICENSE_FIELDS } from "@/constants/accountReview";
import styles from "./LicenseFields.module.scss";

/**
 * Datos de matrícula del martillero / corredor.
 * Se usa en el registro de Persona (si elige martillero) y de Inmobiliaria (martillero responsable).
 */
export default function LicenseFields({
  title = "datos de tu matrícula",
  description = "Los pedimos solo a martilleros y corredores. El equipo de hive los verifica antes de aprobar tu cuenta.",
  formData,
  onInputChange,
  errors = {},
  children,
  tabIndexStart = 10,
}) {
  const t = (n) => tabIndexStart + n;
  return (
    <section className={styles.box} aria-labelledby="license-title">
      <h3 id="license-title" className={styles.title}>{title}</h3>
      <p className={styles.description}>{description}</p>
      <div className={styles.grid}>
        {children}
        <Select
          label="Provincia de matriculación*"
          value={formData[LICENSE_FIELDS.PROVINCIA] || ""}
          onChange={(value) => onInputChange(LICENSE_FIELDS.PROVINCIA, value)}
          options={PROVINCE_OPTIONS}
          placeholder="Seleccionar"
          required
          error={errors[LICENSE_FIELDS.PROVINCIA]}
          tabIndex={t(1)}
        />
        <Input
          label="Ciudad*"
          value={formData[LICENSE_FIELDS.CIUDAD] || ""}
          onChange={(e) => onInputChange(LICENSE_FIELDS.CIUDAD, e.target.value)}
          placeholder="La Plata"
          required
          error={errors[LICENSE_FIELDS.CIUDAD]}
          tabIndex={t(2)}
        />
        <Input
          label="Colegio*"
          value={formData[LICENSE_FIELDS.COLEGIO] || ""}
          onChange={(e) => onInputChange(LICENSE_FIELDS.COLEGIO, e.target.value)}
          placeholder="Colegio de Martilleros y Corredores Públicos de..."
          required
          error={errors[LICENSE_FIELDS.COLEGIO]}
          tabIndex={t(3)}
        />
        <Input
          label="N° de matrícula*"
          value={formData[LICENSE_FIELDS.NUMERO] || ""}
          onChange={(e) => onInputChange(LICENSE_FIELDS.NUMERO, e.target.value)}
          placeholder="Ej.: 1234"
          required
          error={errors[LICENSE_FIELDS.NUMERO]}
          tabIndex={t(4)}
        />
      </div>
    </section>
  );
}
