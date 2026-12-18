import { execSync } from 'child_process';

console.log('🔄 Ejecutando seeder de usuarios MercadoPago...\n');

try {
    execSync(
        'npx sequelize-cli db:seed --seed 20250814100014-demo-mp-test-users.cjs --options-path .sequelizerc.cjs',
        { stdio: 'inherit' }
    );
    console.log('\n✅ Usuarios MercadoPago creados exitosamente');
} catch (error) {
    console.error('\n❌ Error ejecutando seeder:', error.message);
    process.exit(1);
}
