'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface, Sequelize) {
        // Verificar si el anuncio APIA institucional ya existe
        const existingAd = await queryInterface.sequelize.query(
            "SELECT id FROM apia_ads WHERE id = '550e8400-e29b-41d4-a716-446655440001';",
            { type: Sequelize.QueryTypes.SELECT }
        );

        if (existingAd.length > 0) {
            console.log('⚠️  Anuncio APIA institucional ya existe, omitiendo creación');
            return;
        }

        await queryInterface.bulkInsert('apia_ads', [
            // APIA Institucional
            {
                id: '550e8400-e29b-41d4-a716-446655440001',
                asset_url257x257: 'https://apia-plataform.s3.sa-east-1.amazonaws.com/ads/550e8400-e29b-41d4-a716-446655440002-1764338988613-1764338988613.png',
                asset_url393x524: 'https://apia-plataform.s3.sa-east-1.amazonaws.com/ads/550e8400-e29b-41d4-a716-446655440002-1764339062058-1764339062058.png',
                asset_url600x126: 'https://apia-plataform.s3.sa-east-1.amazonaws.com/ads/550e8400-e29b-41d4-a716-446655440002-1764338956287-1764338956288.png',
                click_url: 'https://apia.ar/',
                duration: 80,
                is_active: true,
                created_at: new Date(),
                updated_at: new Date()
            }
        ], {});
        
        console.log('✅ Anuncio APIA institucional creado');
    },

    async down(queryInterface, Sequelize) {
        await queryInterface.bulkDelete('apia_ads', {
            id: '550e8400-e29b-41d4-a716-446655440001'
        }, {});
        
        console.log('✅ Anuncio APIA institucional eliminado');
    }
};