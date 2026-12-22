// Etapa 2 — cuentas revisadas por el equipo de hive antes de habilitarse.

export const APPROVAL_STATUS = Object.freeze({
    PENDING: 'pending',
    APPROVED: 'approved',
    REJECTED: 'rejected',
});

export const APPROVAL_STATUSES = Object.values(APPROVAL_STATUS);

// Ocupación que exige datos de matrícula
export const LICENSED_OCCUPATION = 'Martillero / corredor';

// Ocupaciones sugeridas para cuentas Persona ("Otra" se escribe a mano)
export const OCCUPATIONS = [
    LICENSED_OCCUPATION,
    'Agente inmobiliario',
    'Desarrollador / inversor',
    'Arquitecto',
    'Escribano',
    'Tasador',
    'Abogado',
];

export const requiresLicense = (occupation) =>
    (occupation || '').trim().toLowerCase() === LICENSED_OCCUPATION.toLowerCase();

export const LICENSE_FIELDS = ['licenseProvince', 'licenseCity', 'licenseCollege', 'licenseNumber'];
