module.exports = {
    async up(queryInterface, Sequelize) {
        // Agregar 'expired' al ENUM de payment status
        await queryInterface.sequelize.query(`
            ALTER TYPE enum_payments_status ADD VALUE 'expired';
        `);
    },

    async down(queryInterface, Sequelize) {
        // No se puede remover valores de ENUM en PostgreSQL fácilmente
        // En caso de rollback, se mantendría el valor 'expired'
        console.log('Cannot remove ENUM value in PostgreSQL. Value "expired" will remain.');
    }
};