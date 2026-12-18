module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.sequelize.query(`
            ALTER TYPE enum_payments_payment_method ADD VALUE 'preapproval';
        `);
    },

    async down(queryInterface, Sequelize) {
        // No se puede eliminar valores de ENUM en PostgreSQL fácilmente
        // Se requeriría recrear el tipo completo
        console.log('Cannot remove ENUM value in PostgreSQL. Manual intervention required.');
    }
};
