import { Input, Select } from "@/components";
import LicenseFields from "@/components/auth/LicenseFields/LicenseFields";
import {
  OCCUPATION_OPTIONS,
  OTHER_OCCUPATION,
  requiresLicense,
} from "@/constants/accountReview";
import Link from "next/link";
import {
  FIELD_LABELS,
  FIELD_PLACEHOLDERS,
  FORM_FIELDS,
} from "@/constants/personForm";
import styles from "./PersonForm.module.scss";

export default function PersonFormStage2({ formData, onInputChange, errors }) {
  const occupation = formData[FORM_FIELDS.OCUPACION] || "";

  return (
    <>
      <div className={styles.formFieldsRow}>
        <div className={styles.leftColumn}>
          <div className={styles.formField}>
            <Select
              label={FIELD_LABELS.OCUPACION}
              value={occupation}
              onChange={(value) => onInputChange(FORM_FIELDS.OCUPACION, value)}
              options={OCCUPATION_OPTIONS}
              placeholder={FIELD_PLACEHOLDERS.OCUPACION}
              required={true}
              error={errors[FORM_FIELDS.OCUPACION]}
              tabIndex={1}
            />
          </div>
          {occupation === OTHER_OCCUPATION && (
            <div className={styles.formField}>
              <Input
                label={FIELD_LABELS.OCUPACION_OTRA}
                value={formData[FORM_FIELDS.OCUPACION_OTRA] || ""}
                onChange={(e) =>
                  onInputChange(FORM_FIELDS.OCUPACION_OTRA, e.target.value)
                }
                placeholder={FIELD_PLACEHOLDERS.OCUPACION_OTRA}
                required={true}
                error={errors[FORM_FIELDS.OCUPACION_OTRA]}
                tabIndex={2}
              />
            </div>
          )}
        </div>
        <div className={styles.rightColumn}>
          <div className={styles.formField}>
            <Input
              label={FIELD_LABELS.EMPRESA}
              value={formData[FORM_FIELDS.EMPRESA] || ""}
              onChange={(e) =>
                onInputChange(FORM_FIELDS.EMPRESA, e.target.value)
              }
              placeholder={FIELD_PLACEHOLDERS.EMPRESA}
              error={errors[FORM_FIELDS.EMPRESA]}
              tabIndex={3}
            />
          </div>
        </div>
      </div>

      {requiresLicense(occupation) && (
        <LicenseFields
          formData={formData}
          onInputChange={onInputChange}
          errors={errors}
          tabIndexStart={3}
        />
      )}

      <div className={styles.formField}>
        <label className={styles.checkboxLabel}>
          <input
            type="checkbox"
            checked={formData[FORM_FIELDS.ACEPTA_TERMINOS] || false}
            onChange={(e) =>
              onInputChange(FORM_FIELDS.ACEPTA_TERMINOS, e.target.checked)
            }
            className={styles.checkbox}
            required
          />
          <span className={styles.checkboxText}>
            Acepto los{" "}
            <Link
              href="/terminos-y-condiciones"
              target="_blank"
              rel="noopener noreferrer"
              className={styles.link}
            >
              términos y condiciones
            </Link>{" "}
            y la{" "}
            <Link
              href="/politica-de-privacidad"
              target="_blank"
              rel="noopener noreferrer"
              className={styles.link}
            >
              política de privacidad
            </Link>
            *
          </span>
        </label>
        {errors?.[FORM_FIELDS.ACEPTA_TERMINOS] && (
          <span className={styles.checkboxError}>
            {errors[FORM_FIELDS.ACEPTA_TERMINOS]}
          </span>
        )}
      </div>
    </>
  );
}
