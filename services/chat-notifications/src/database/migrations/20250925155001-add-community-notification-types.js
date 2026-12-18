'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // Verificar si el ENUM existe y agregar valores solo si no existen
    try {
      await queryInterface.sequelize.query(`
        DO $$
        BEGIN
          IF NOT EXISTS (SELECT 1 FROM pg_enum WHERE enumlabel = 'community_post_new') THEN
            ALTER TYPE "enum_Notifications_type" ADD VALUE 'community_post_new';
          END IF;
          IF NOT EXISTS (SELECT 1 FROM pg_enum WHERE enumlabel = 'community_post_comment') THEN
            ALTER TYPE "enum_Notifications_type" ADD VALUE 'community_post_comment';
          END IF;
          IF NOT EXISTS (SELECT 1 FROM pg_enum WHERE enumlabel = 'community_post_like') THEN
            ALTER TYPE "enum_Notifications_type" ADD VALUE 'community_post_like';
          END IF;
          IF NOT EXISTS (SELECT 1 FROM pg_enum WHERE enumlabel = 'community_post_tag') THEN
            ALTER TYPE "enum_Notifications_type" ADD VALUE 'community_post_tag';
          END IF;
          IF NOT EXISTS (SELECT 1 FROM pg_enum WHERE enumlabel = 'community_post_share') THEN
            ALTER TYPE "enum_Notifications_type" ADD VALUE 'community_post_share';
          END IF;
          IF NOT EXISTS (SELECT 1 FROM pg_enum WHERE enumlabel = 'community_member_join') THEN
            ALTER TYPE "enum_Notifications_type" ADD VALUE 'community_member_join';
          END IF;
        END
        $$;
      `);
    } catch (error) {
      console.log('⚠️  ENUM values may already exist:', error.message);
    }
  },

  async down(queryInterface, Sequelize) {
    // No se pueden eliminar valores de un ENUM en PostgreSQL fácilmente
    // En caso de rollback, sería necesario recrear el ENUM completo
    console.log('Cannot remove ENUM values in PostgreSQL. Manual intervention required.');
  }
};