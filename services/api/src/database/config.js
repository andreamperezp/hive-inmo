import 'dotenv/config';

export default {
  development: {
    logging: false, // Log SQL request
    username: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    migrationStorage: "sequelize",
    seederStorage: "sequelize",
    dialect: 'postgres',
    dialectOptions: process.env.DB_SSL === 'true' ? { ssl: { require: true, rejectUnauthorized: false } } : {}
  },
  test: {
    logging: false, // Log SQL request
    username: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    migrationStorage: "sequelize",
    seederStorage: "sequelize",
    dialect: 'postgres',
    dialectOptions: process.env.DB_SSL === 'true' ? { ssl: { require: true, rejectUnauthorized: false } } : {}
  },
  production: {
    logging: false, // Log SQL request
    username: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    migrationStorage: "sequelize",
    seederStorage: "sequelize",
    dialect: 'postgres',
    dialectOptions: process.env.DB_SSL === 'true' ? { ssl: { require: true, rejectUnauthorized: false } } : {}
  }
};