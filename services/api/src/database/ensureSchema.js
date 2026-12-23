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

// Anuncios v2: fechas con hora, 4 espacios y anuncio por defecto por espacio.
async function ensureAdsSchema(sequelize, qi) {
    let ads;
    try {
        ads = await qi.describeTable('ads');
    } catch {
        return; // la crea sync()
    }
    const TZ = 'America/Argentina/Buenos_Aires';
    if (String(ads.starts_at?.type).toUpperCase() === 'DATE') {
        await sequelize.query(`ALTER TABLE ads ALTER COLUMN starts_at TYPE TIMESTAMPTZ USING (starts_at::timestamp AT TIME ZONE '${TZ}')`);
        await sequelize.query(`ALTER TABLE ads ALTER COLUMN ends_at TYPE TIMESTAMPTZ USING ((ends_at::timestamp + interval '23 hours 59 minutes') AT TIME ZONE '${TZ}')`);
        console.log('🧱 ads: fechas con hora');
    }
    await sequelize.query('ALTER TABLE ads ALTER COLUMN starts_at DROP NOT NULL');
    await sequelize.query('ALTER TABLE ads ALTER COLUMN ends_at DROP NOT NULL');
    if (!ads.is_default) await qi.addColumn('ads', 'is_default', { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false });
    if (!ads.feed_every) await qi.addColumn('ads', 'feed_every', { type: DataTypes.INTEGER, allowNull: true });
    // El banner lateral de antes pasa a ser el cuadrado de arriba a la derecha
    await sequelize.query("UPDATE ads SET placement = 'right_top' WHERE placement = 'sidebar'");
}

export default async function ensureSchema(sequelize) {
    const qi = sequelize.getQueryInterface();
    await ensureAdsSchema(sequelize, qi);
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
