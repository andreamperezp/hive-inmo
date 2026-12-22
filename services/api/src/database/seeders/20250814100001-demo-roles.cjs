'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Verificar si los roles ya existen
    const existingRoles = await queryInterface.sequelize.query(
      'SELECT id FROM roles WHERE id IN (1, 2, 3, 4);',
      { type: Sequelize.QueryTypes.SELECT }
    );

    if (existingRoles.length > 0) {
      console.log('⚠️  Los roles ya existen en el sistema, omitiendo creación');
      return;
    }

    await queryInterface.bulkInsert('roles', [
      {
        id: 1,
        key: 'persona',
        name: 'Persona',
        description: 'Usuario individual - persona física',
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        id: 2,
        key: 'empresa',
        name: 'Empresa',
        description: 'Empresa o entidad comercial',
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        id: 3,
        key: 'parque_industrial',
        name: 'Parque Industrial',
        description: 'Parque industrial',
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        id: 4,
        key: 'super_admin',
        name: 'Super Administrador',
        description: 'Administrador del sistema',
        created_at: new Date(),
        updated_at: new Date()
      }
    ], {});
    
    console.log('✅ Creados 4 roles de demostración');
  },

  async down(queryInterface, Sequelize) {
    // Verificar si hay usuarios que no son de los seeders (por email)
    const nonSeederUsers = await queryInterface.sequelize.query(
      `SELECT COUNT(*) as count FROM users 
       WHERE email NOT LIKE '%@persona.com' 
       AND email NOT LIKE '%@empresa.com'
       AND email NOT LIKE '%@hive.test';`,
      { type: Sequelize.QueryTypes.SELECT }
    );

    if (parseInt(nonSeederUsers[0].count) > 0) {
      console.log('⚠️  No se pueden eliminar los roles: existen usuarios reales en el sistema');
      console.log(`   Usuarios no-seeder encontrados: ${nonSeederUsers[0].count}`);
      return;
    }

    await queryInterface.bulkDelete('roles', {
      id: [1, 2, 3, 4]
    }, {});
    
    console.log('✅ Roles de demostración eliminados');
  }
};