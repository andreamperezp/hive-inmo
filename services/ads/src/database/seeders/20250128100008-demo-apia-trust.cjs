'use strict';

module.exports = {
    async up(queryInterface, Sequelize) {
        const existingAd = await queryInterface.sequelize.query(
            "SELECT id FROM apia_ads WHERE id = '550e8400-e29b-41d4-a716-446655440008';",
            { type: Sequelize.QueryTypes.SELECT }
        );

        if (existingAd.length > 0) {
            console.log('⚠️  Anuncio TRUST ya existe, omitiendo creación');
            return;
        }

        await queryInterface.bulkInsert('apia_ads', [
            {
                id: '550e8400-e29b-41d4-a716-446655440008',
                asset_url257x257: 'https://apia-plataform.s3.sa-east-1.amazonaws.com/ads/51501f45-88ba-495b-90d7-e0445088e989-1765895821756-1765895821759.gif',
                asset_url393x524: 'https://apia-plataform.s3.sa-east-1.amazonaws.com/ads/51501f45-88ba-495b-90d7-e0445088e989-1765895664691-1765895664694.gif',
                asset_url600x126: 'https://apia-plataform.s3.sa-east-1.amazonaws.com/ads/51501f45-88ba-495b-90d7-e0445088e989-1765895690079-1765895690079.gif',
                click_url: 'https://www.trustfund.com.ar/plan-home',
                duration: 80,
                is_active: true,
                created_at: new Date(),
                updated_at: new Date()
            }
        ], {});
        
        console.log('✅ Anuncio TRUST creado');
    },

    async down(queryInterface, Sequelize) {
        await queryInterface.bulkDelete('apia_ads', {
            id: '550e8400-e29b-41d4-a716-446655440008'
        }, {});
        
        console.log('✅ Anuncio TRUST eliminado');
    }
};
