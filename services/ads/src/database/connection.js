import { Sequelize } from 'sequelize';
import config from './config.cjs';

const env = process.env.NODE_ENV || 'development';
const dbConfig = config[env];

const sequelize = new Sequelize(
    dbConfig.database,
    dbConfig.username,
    dbConfig.password,
    {
        host: dbConfig.host,
        port: dbConfig.port,
        dialect: dbConfig.dialect,
        logging: false, // Desactivar logs SQL
        pool: {
            max: 50,        // Aumentado para webhooks concurrentes
            min: 10,
            acquire: 60000, // 60s timeout (webhooks pueden tardar)
            idle: 10000,
            evict: 5000     // Liberar conexiones idle cada 5s
        },
        define: dbConfig.define
    }
);

/**
 * Test database connection
 */
const testConnection = async () => {
    try {
        await sequelize.authenticate();
        // Colores ANSI
        const cyan = "\x1b[36m";
        const yellow = "\x1b[33m";
        const green = "\x1b[32m";
        const reset = "\x1b[0m";

        console.log(`
        ${green}✅ Database Connection Established${reset}
        -----------------------------------
        ${yellow}Host:${reset}     ${cyan}${dbConfig.host}:${dbConfig.port}${reset}
        ${yellow}User:${reset}     ${cyan}${dbConfig.username}${reset}
        ${yellow}DB:${reset}       ${cyan}${dbConfig.database}${reset}
        ${yellow}Logging:${reset}  ${cyan}${dbConfig.logging}${reset}
        ${yellow}Modo:${reset}     ${cyan}${process.env.NODE_ENV}${reset}
        -----------------------------------
        `);
        return true;
    } catch (error) {
        console.error('❌ Unable to connect to the database:', error.message);
        return false;
    }
};

export { sequelize, testConnection };