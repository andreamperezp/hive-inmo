'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface, Sequelize) {
        // Verificar si el anuncio ELEMENTOS ya existe
        const existingAd = await queryInterface.sequelize.query(
            "SELECT id FROM apia_ads WHERE id = '550e8400-e29b-41d4-a716-446655440003';",
            { type: Sequelize.QueryTypes.SELECT }
        );

        if (existingAd.length > 0) {
            console.log('⚠️  Anuncio ELEMENTOS ya existe, omitiendo creación');
            return;
        }

        await queryInterface.bulkInsert('apia_ads', [
            {
                id: '550e8400-e29b-41d4-a716-446655440003',
                asset_url257x257: 'https://apia-plataform.s3.sa-east-1.amazonaws.com/ads/550e8400-e29b-41d4-a716-446655440002-1765456119528-1765456119529.png',
                asset_url393x524: 'https://apia-plataform.s3.sa-east-1.amazonaws.com/ads/550e8400-e29b-41d4-a716-446655440002-1765456165707-1765456165708.png',
                asset_url600x126: 'https://apia-plataform.s3.sa-east-1.amazonaws.com/ads/550e8400-e29b-41d4-a716-446655440002-1765456224008-1765456224009.png',
                click_url: 'https://www.elementosconstruccion.com.ar/',
                duration: 80,
                is_active: true,
                created_at: new Date(),
                updated_at: new Date()
            }
        ], {});
        
        console.log('✅ Anuncio ELEMENTOS creado');
    },

    async down(queryInterface, Sequelize) {
        await queryInterface.bulkDelete('apia_ads', {
            id: '550e8400-e29b-41d4-a716-446655440003'
        }, {});
        
        console.log('✅ Anuncio ELEMENTOS eliminado');
    }
};