module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.addColumn('subscription_plans', 'previous_price', {
            type: Sequelize.DECIMAL(10, 2),
            allowNull: true,
            after: 'price'
        });
    },

    async down(queryInterface, Sequelize) {
        await queryInterface.removeColumn('subscription_plans', 'previous_price');
    }
};