'use strict';

module.exports = {
    async up(queryInterface, Sequelize) {
        const existingAd = await queryInterface.sequelize.query(
            "SELECT id FROM apia_ads WHERE id = '550e8400-e29b-41d4-a716-446655440007';",
            { type: Sequelize.QueryTypes.SELECT }
        );

        if (existingAd.length > 0) {
            console.log('⚠️  Anuncio MERCI ya existe, omitiendo creación');
            return;
        }

        await queryInterface.bulkInsert('apia_ads', [
            {
                id: '550e8400-e29b-41d4-a716-446655440007',
                asset_url257x257: 'https://apia-plataform.s3.sa-east-1.amazonaws.com/ads/51501f45-88ba-495b-90d7-e0445088e989-1765895485398-1765895485399.gif',
                asset_url393x524: 'https://apia-plataform.s3.sa-east-1.amazonaws.com/ads/51501f45-88ba-495b-90d7-e0445088e989-1765895398443-1765895398446.gif',
                asset_url600x126: 'https://apia-plataform.s3.sa-east-1.amazonaws.com/ads/51501f45-88ba-495b-90d7-e0445088e989-1765895540446-1765895540446.gif',
                click_url: 'https://mercibroker.com.ar/',
                duration: 80,
                is_active: true,
                created_at: new Date(),
                updated_at: new Date()
            }
        ], {});
        
        console.log('✅ Anuncio MERCI creado');
    },

    async down(queryInterface, Sequelize) {
        await queryInterface.bulkDelete('apia_ads', {
            id: '550e8400-e29b-41d4-a716-446655440007'
        }, {});
        
        console.log('✅ Anuncio MERCI eliminado');
    }
};
