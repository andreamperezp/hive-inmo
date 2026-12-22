'use strict';

const FRONTEND = (process.env.FRONTEND_URL || 'http://localhost:3000').replace(/\/$/, '');
const ID = '550e8400-e29b-41d4-a716-446655440001';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface, Sequelize) {
        const existing = await queryInterface.sequelize.query(
            `SELECT id FROM house_ads WHERE id = '${ID}';`,
            { type: Sequelize.QueryTypes.SELECT }
        );
        if (existing.length > 0) return;

        await queryInterface.bulkInsert('house_ads', [{
            id: ID,
            asset_url257x257: `${FRONTEND}/images/ads/hive-257x257.png`,
            asset_url393x524: `${FRONTEND}/images/ads/hive-393x524.png`,
            asset_url600x126: `${FRONTEND}/images/ads/hive-600x126.png`,
            click_url: FRONTEND,
            duration: 80,
            is_active: true,
            created_at: new Date(),
            updated_at: new Date(),
        }], {});
    },

    async down(queryInterface) {
        await queryInterface.bulkDelete('house_ads', { id: ID }, {});
    }
};
