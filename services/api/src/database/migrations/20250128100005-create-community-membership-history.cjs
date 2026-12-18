module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.createTable('community_membership_history', {
            id: {
                type: Sequelize.UUID,
                defaultValue: Sequelize.UUIDV4,
                primaryKey: true
            },
            community_id: {
                type: Sequelize.UUID,
                allowNull: false,
                references: {
                    model: 'communities',
                    key: 'id'
                },
                onUpdate: 'CASCADE',
                onDelete: 'CASCADE'
            },
            user_id: {
                type: Sequelize.UUID,
                allowNull: false,
                references: {
                    model: 'users',
                    key: 'id'
                },
                onUpdate: 'CASCADE',
                onDelete: 'CASCADE'
            },
            exit_type: {
                type: Sequelize.ENUM('voluntary', 'removed', 'blocked'),
                allowNull: false,
                comment: 'voluntary: usuario abandonó, removed: expulsado por admin, blocked: bloqueado y eliminado'
            },
            previous_role: {
                type: Sequelize.STRING(50),
                allowNull: true,
                comment: 'Rol que tenía antes de salir (member, admin)'
            },
            exit_reason: {
                type: Sequelize.TEXT,
                allowNull: true,
                comment: 'Razón de bloqueo o expulsión'
            },
            removed_by: {
                type: Sequelize.UUID,
                allowNull: true,
                references: {
                    model: 'users',
                    key: 'id'
                },
                onUpdate: 'CASCADE',
                onDelete: 'SET NULL',
                comment: 'Admin que expulsó/bloqueó al usuario'
            },
            exit_date: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
            },
            created_at: {
                type: Sequelize.DATE,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
            },
            updated_at: {
                type: Sequelize.DATE,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
            }
        });

        // Índices para búsquedas rápidas
        await queryInterface.addIndex('community_membership_history', ['community_id', 'user_id']);
        await queryInterface.addIndex('community_membership_history', ['user_id']);
        await queryInterface.addIndex('community_membership_history', ['exit_type']);
    },

    async down(queryInterface, Sequelize) {
        await queryInterface.dropTable('community_membership_history');
    }
};
