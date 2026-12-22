import { Input } from "@/components";
import LicenseFields from "@/components/auth/LicenseFields/LicenseFields";
import styles from "./BusinessForm.module.scss";

export default function BusinessFormStage2({
  formData,
  onInputChange,
  errors,
}) {
  return (
    <>
      <div className={styles.formFieldsContainer}>
        <div className={styles.leftColumn}>
          <div className={styles.formField}>
            <Input
              id="localidad"
              label="Localidad*"
              value={formData.localidad}
              onChange={(e) => onInputChange("localidad", e.target.value)}
              placeholder="Berazategui"
              required
              error={errors.localidad}
              tabIndex={3}
            />
          </div>
        </div>

        <div className={styles.rightColumn}>
          <div className={styles.formField}>
            <Input
              id="direccion"
              label="Dirección*"
              value={formData.direccion}
              onChange={(e) => onInputChange("direccion", e.target.value)}
              placeholder="55 #458"
              required
              error={errors.direccion}
              tabIndex={2}
            />
          </div>
        </div>
      </div>

      <LicenseFields
        title="martillero responsable"
        description="Toda inmobiliaria declara al martillero que firma. El equipo de hive lo verifica antes de aprobar la cuenta."
        formData={formData}
        onInputChange={onInputChange}
        errors={errors}
        tabIndexStart={4}
      >
        <div style={{ gridColumn: "1 / -1" }}>
          <Input
            id="martilleroNombre"
            label="Nombre y apellido del martillero*"
            value={formData.martilleroNombre || ""}
            onChange={(e) => onInputChange("martilleroNombre", e.target.value)}
            placeholder="Ricardo Gómez"
            required
            error={errors.martilleroNombre}
            tabIndex={4}
          />
        </div>
      </LicenseFields>
    </>
  );
}
