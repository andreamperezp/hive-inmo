import { Sequelize } from 'sequelize';
import config from './config.js';

const env = process.env.NODE_ENV || 'development';
const dbConfig = config[env];

const sequelize = new Sequelize(dbConfig.database, dbConfig.username, dbConfig.password, dbConfig);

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