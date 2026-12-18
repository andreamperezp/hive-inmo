'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // Cambiar el campo type de ENUM a VARCHAR
    await queryInterface.changeColumn('Notifications', 'type', {
      type: Sequelize.STRING,
      allowNull: false
    });
    
    // Eliminar el ENUM que ya no se usa
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_Notifications_type" CASCADE;');
  },

  async down(queryInterface, Sequelize) {
    // Para el rollback, simplemente mantener como STRING
    // No intentar recrear el ENUM porque hay valores desconocidos
    console.log('⚠️  Rollback: Manteniendo type como STRING debido a valores ENUM incompatibles');
    
    // El campo ya está como STRING, no hacer nada
    // Si necesitas ENUM, hazlo manualmente después del rollback
  }
};