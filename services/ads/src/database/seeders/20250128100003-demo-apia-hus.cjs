'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface, Sequelize) {
        // Verificar si el anuncio HUS ya existe
        const existingAd = await queryInterface.sequelize.query(
            "SELECT id FROM apia_ads WHERE id = '550e8400-e29b-41d4-a716-446655440002';",
            { type: Sequelize.QueryTypes.SELECT }
        );

        if (existingAd.length > 0) {
            console.log('⚠️  Anuncio HUS ya existe, omitiendo creación');
            return;
        }

        await queryInterface.bulkInsert('apia_ads', [
            {
                id: '550e8400-e29b-41d4-a716-446655440002',
                asset_url257x257: 'https://apia-plataform.s3.sa-east-1.amazonaws.com/ads/550e8400-e29b-41d4-a716-446655440002-1765455760726-1765455760729.gif',
                asset_url393x524: 'https://apia-plataform.s3.sa-east-1.amazonaws.com/ads/550e8400-e29b-41d4-a716-446655440002-1765455900371-1765455900371.gif',
                asset_url600x126: 'https://apia-plataform.s3.sa-east-1.amazonaws.com/ads/550e8400-e29b-41d4-a716-446655440002-1765455960262-1765455960262.gif',
                click_url: 'https://hus.com.ar/',
                duration: 80,
                is_active: true,
                created_at: new Date(),
                updated_at: new Date()
            }
        ], {});
        
        console.log('✅ Anuncio HUS creado');
    },

    async down(queryInterface, Sequelize) {
        await queryInterface.bulkDelete('apia_ads', {
            id: '550e8400-e29b-41d4-a716-446655440002'
        }, {});
        
        console.log('✅ Anuncio HUS eliminado');
    }
};