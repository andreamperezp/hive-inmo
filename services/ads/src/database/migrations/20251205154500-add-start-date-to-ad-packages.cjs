module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.addColumn('ad_packages', 'start_date', {
            type: Sequelize.DATEONLY,
            allowNull: true
        });
    },

    async down(queryInterface, Sequelize) {
        await queryInterface.removeColumn('ad_packages', 'start_date');
    }
};