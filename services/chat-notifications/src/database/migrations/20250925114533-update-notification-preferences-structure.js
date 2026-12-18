'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // Obtener todos los registros existentes
    const [results] = await queryInterface.sequelize.query(
      'SELECT id, preferences FROM "NotificationPreferences"'
    );

    // Actualizar cada registro
    for (const record of results) {
      const oldPreferences = record.preferences;
      const newPreferences = {};

      // Convertir estructura antigua { inApp: true, email: false } a boolean directo
      for (const [key, value] of Object.entries(oldPreferences)) {
        if (typeof value === 'object' && value.inApp !== undefined) {
          newPreferences[key] = value.inApp; // Solo tomar el valor inApp
        } else if (typeof value === 'boolean') {
          newPreferences[key] = value; // Ya está en formato correcto
        }
      }

      // Actualizar el registro
      await queryInterface.sequelize.query(
        'UPDATE "NotificationPreferences" SET preferences = :preferences WHERE id = :id',
        {
          replacements: {
            preferences: JSON.stringify(newPreferences),
            id: record.id
          }
        }
      );
    }
  },

  async down(queryInterface, Sequelize) {
    // Revertir a estructura anterior
    const [results] = await queryInterface.sequelize.query(
      'SELECT id, preferences FROM "NotificationPreferences"'
    );

    for (const record of results) {
      const oldPreferences = record.preferences;
      const newPreferences = {};

      // Convertir boolean directo a estructura { inApp: boolean, email: false }
      for (const [key, value] of Object.entries(oldPreferences)) {
        if (typeof value === 'boolean') {
          newPreferences[key] = { inApp: value, email: false };
        }
      }

      await queryInterface.sequelize.query(
        'UPDATE "NotificationPreferences" SET preferences = :preferences WHERE id = :id',
        {
          replacements: {
            preferences: JSON.stringify(newPreferences),
            id: record.id
          }
        }
      );
    }
  }
};