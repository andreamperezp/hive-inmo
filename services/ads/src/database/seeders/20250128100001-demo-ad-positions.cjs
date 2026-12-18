'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface, Sequelize) {
        // Verificar si las posiciones publicitarias ya existen
        const existingPositions = await queryInterface.sequelize.query(
            'SELECT id FROM ad_positions WHERE id IN (1, 2, 3, 4);',
            { type: Sequelize.QueryTypes.SELECT }
        );

        if (existingPositions.length > 0) {
            console.log('⚠️  Las posiciones publicitarias ya existen en el sistema, omitiendo creación');
            return;
        }

        await queryInterface.bulkInsert('ad_positions', [
            {
                id: 1,
                position_number: 1,
                name: 'Posición 1 - Superior Izquierda',
                dimensions: '257x257',
                base_price: 10.00,
                is_active: true,
                created_at: new Date(),
                updated_at: new Date()
            },
            {
                id: 2,
                position_number: 2,
                name: 'Posición 2 - Inferior Izquierda',
                dimensions: '257x257',
                base_price: 9.17,
                is_active: true,
                created_at: new Date(),
                updated_at: new Date()
            },
            {
                id: 3,
                position_number: 3,
                name: 'Posición 3 - Lateral Derecha',
                dimensions: '393x524',
                base_price: 7.50,
                is_active: true,
                created_at: new Date(),
                updated_at: new Date()
            },
            {
                id: 4,
                position_number: 4,
                name: 'Posición 4 - Centro Inferior',
                dimensions: '600x126',
                base_price: 6.67,
                is_active: true,
                created_at: new Date(),
                updated_at: new Date()
            }
        ], {});
        
        console.log('✅ Creadas 4 posiciones publicitarias de demostración');
    },

    async down(queryInterface, Sequelize) {
        // Verificar si hay anuncios activos en estas posiciones
        const activeAds = await queryInterface.sequelize.query(
            `SELECT COUNT(*) as count FROM ad_packages 
             WHERE position IN (1, 2, 3, 4) 
             AND payment_status = 'paid' 
             AND status = 'active';`,
            { type: Sequelize.QueryTypes.SELECT }
        );

        if (parseInt(activeAds[0].count) > 0) {
            console.log('⚠️  No se pueden eliminar las posiciones: existen anuncios activos');
            console.log(`   Anuncios activos encontrados: ${activeAds[0].count}`);
            return;
        }

        await queryInterface.bulkDelete('ad_positions', {
            id: [1, 2, 3, 4]
        }, {});
        
        console.log('✅ Posiciones publicitarias de demostración eliminadas');
    }
};