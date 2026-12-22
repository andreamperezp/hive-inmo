// Etapa 2 — ocupaciones y matrícula (espejo de services/api/src/app/config/accountReview.js)
export const LICENSED_OCCUPATION = "Martillero / corredor";
export const OTHER_OCCUPATION = "Otra";

export const OCCUPATION_OPTIONS = [
  { value: LICENSED_OCCUPATION, label: LICENSED_OCCUPATION },
  { value: "Agente inmobiliario", label: "Agente inmobiliario" },
  { value: "Desarrollador / inversor", label: "Desarrollador / inversor" },
  { value: "Arquitecto", label: "Arquitecto" },
  { value: "Escribano", label: "Escribano" },
  { value: "Tasador", label: "Tasador" },
  { value: "Abogado", label: "Abogado" },
  { value: OTHER_OCCUPATION, label: "Otra (la escribís vos)" },
];

export const LICENSE_FIELDS = {
  PROVINCIA: "matriculaProvincia",
  CIUDAD: "matriculaCiudad",
  COLEGIO: "matriculaColegio",
  NUMERO: "matriculaNumero",
};

export const LICENSE_FIELD_LIST = Object.values(LICENSE_FIELDS);

export const requiresLicense = (occupation) =>
  (occupation || "").trim().toLowerCase() === LICENSED_OCCUPATION.toLowerCase();

export const PENDING_MESSAGE =
  "Disponible cuando aprueben tu cuenta";
