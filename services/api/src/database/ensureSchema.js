// Agrega columnas nuevas a tablas que ya existen.
// sequelize.sync({ force: false }) solo crea tablas faltantes: no suma columnas
// a una base que ya tiene datos. Esto corre al iniciar la API y es idempotente.
import { DataTypes } from 'sequelize';

const USER_COLUMNS = {
    // Las cuentas existentes quedan aprobadas; el registro crea las nuevas en 'pending'.
    approval_status: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'approved' },
    reviewed_at: { type: DataTypes.DATE, allowNull: true },
    reviewed_by: { type: DataTypes.UUID, allowNull: true },
    rejection_reason: { type: DataTypes.TEXT, allowNull: true },
    occupation: { type: DataTypes.STRING(120), allowNull: true },
    broker_name: { type: DataTypes.STRING(200), allowNull: true },
    license_province: { type: DataTypes.STRING(100), allowNull: true },
    license_city: { type: DataTypes.STRING(100), allowNull: true },
    license_college: { type: DataTypes.STRING(200), allowNull: true },
    license_number: { type: DataTypes.STRING(40), allowNull: true },
};

export default async function ensureSchema(sequelize) {
    const qi = sequelize.getQueryInterface();
    let table;
    try {
        table = await qi.describeTable('users');
    } catch {
        return; // tabla inexistente: la crea sync() con todas las columnas
    }
    for (const [column, spec] of Object.entries(USER_COLUMNS)) {
        if (!table[column]) {
            await qi.addColumn('users', column, spec);
            console.log(`🧱 users.${column} agregada`);
        }
    }
}
