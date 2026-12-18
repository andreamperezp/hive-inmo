import databaseManager from '../src/database/manager.js';

/**
 * Script para verificar y resolver bloqueos de base de datos
 */
class DatabaseLockChecker {
    async checkActiveConnections() {
        try {
            const [results] = await databaseManager.sequelize.query(`
                SELECT 
                    pid,
                    now() - pg_stat_activity.query_start AS duration,
                    query,
                    state
                FROM pg_stat_activity 
                WHERE (now() - pg_stat_activity.query_start) > interval '30 seconds'
                AND state = 'active'
                ORDER BY duration DESC;
            `);

            console.log('🔍 Conexiones activas (>30s):');
            results.forEach(row => {
                console.log(`PID: ${row.pid}, Duración: ${row.duration}, Estado: ${row.state}`);
                console.log(`Query: ${row.query?.substring(0, 100)}...`);
                console.log('---');
            });

            return results;
        } catch (error) {
            console.error('❌ Error verificando conexiones:', error.message);
        }
    }

    async checkTableLocks() {
        try {
            const [results] = await databaseManager.sequelize.query(`
                SELECT 
                    t.relname as table_name,
                    l.locktype,
                    l.mode,
                    l.granted,
                    a.pid,
                    a.query
                FROM pg_locks l
                JOIN pg_stat_activity a ON l.pid = a.pid
                JOIN pg_class t ON l.relation = t.oid
                WHERE t.relname IN ('minute_slots', 'ad_packages', 'ad_positions')
                ORDER BY t.relname, l.granted;
            `);

            console.log('🔒 Bloqueos en tablas principales:');
            results.forEach(row => {
                console.log(`Tabla: ${row.table_name}, Modo: ${row.mode}, Concedido: ${row.granted}, PID: ${row.pid}`);
            });

            return results;
        } catch (error) {
            console.error('❌ Error verificando bloqueos:', error.message);
        }
    }

    async killLongRunningQueries() {
        try {
            const [longQueries] = await databaseManager.sequelize.query(`
                SELECT pid, query_start, query
                FROM pg_stat_activity 
                WHERE (now() - pg_stat_activity.query_start) > interval '2 minutes'
                AND state = 'active'
                AND query LIKE '%minute_slots%';
            `);

            console.log(`🚨 Encontradas ${longQueries.length} queries largas en minute_slots`);

            for (const query of longQueries) {
                console.log(`⚠️ Terminando PID ${query.pid} (${query.query_start})`);
                await databaseManager.sequelize.query(`SELECT pg_terminate_backend(${query.pid});`);
            }

            return longQueries.length;
        } catch (error) {
            console.error('❌ Error terminando queries:', error.message);
        }
    }

    async getTableStats() {
        try {
            const [results] = await databaseManager.sequelize.query(`
                SELECT 
                    schemaname,
                    tablename,
                    n_tup_ins as inserts,
                    n_tup_upd as updates,
                    n_tup_del as deletes,
                    n_live_tup as live_rows
                FROM pg_stat_user_tables 
                WHERE tablename IN ('minute_slots', 'ad_packages', 'ad_positions')
                ORDER BY tablename;
            `);

            console.log('📊 Estadísticas de tablas:');
            results.forEach(row => {
                console.log(`${row.tablename}: ${row.live_rows} filas, ${row.inserts} inserts, ${row.updates} updates`);
            });

            return results;
        } catch (error) {
            console.error('❌ Error obteniendo estadísticas:', error.message);
        }
    }

    async runFullCheck() {
        console.log('🔍 Iniciando verificación completa de base de datos...\n');
        
        await this.getTableStats();
        console.log('\n');
        
        await this.checkActiveConnections();
        console.log('\n');
        
        await this.checkTableLocks();
        console.log('\n');
        
        const killedQueries = await this.killLongRunningQueries();
        
        console.log(`\n✅ Verificación completada. ${killedQueries || 0} queries terminadas.`);
        
        process.exit(0);
    }
}

// Ejecutar si se llama directamente
if (import.meta.url === `file://${process.argv[1]}`) {
    const checker = new DatabaseLockChecker();
    checker.runFullCheck();
}

export default DatabaseLockChecker;