import { io } from '../../../server.js';
import adSimpleService from './adSimpleService.js';

class AdBroadcastService {
    constructor() {
        this.lastAdsCache = new Map(); // Cache de últimos anuncios por posición
    }

    /**
     * Enviar anuncio actual a todos los clientes suscritos a una posición
     */
    async broadcastAdToPosition(position) {
        try {
            const response = await fetch(`http://localhost:${process.env.PORT || 3003}/api/v1/ads/minute-position/${position}/now`, {
                headers: { 'X-API-Key': process.env.API_KEY || 'apia-ads-secret-key-2024' }
            });
            
            if (!response.ok) {
                throw new Error(`Failed to fetch ad for position ${position}`);
            }
            
            const adData = await response.json();
            
            io.to(`position-${position}`).emit('adUpdate', {
                position,
                ...adData,
                timestamp: new Date().toISOString()
            });

            if (process.env.NODE_ENV === 'development') {
                console.log(`📡 Broadcasted ad to position ${position}`);
            }
        } catch (error) {
            console.error(`❌ Error broadcasting ad to position ${position}:`, error);
        }
    }

    /**
     * Verificar si el anuncio cambió comparando con cache
     */
    _hasAdChanged(position, newAd) {
        const lastAd = this.lastAdsCache.get(position);
        
        if (!lastAd) return true; // Primera vez
        
        // Para anuncios APIA (fallback), comparar ad_id porque rotan
        if (newAd.is_apia) {
            return lastAd.ad_id !== newAd.ad_id;
        }
        
        // Para anuncios pagados, comparar ID del paquete
        return lastAd.ad_id !== newAd.ad_id;
    }

    /**
     * Enviar anuncios solo si cambiaron
     */
    async broadcastToAllPositions() {
        try {
            const response = await fetch(`http://localhost:${process.env.PORT || 3003}/api/v1/ads/all-positions/now`, {
                headers: { 'X-API-Key': process.env.API_KEY || 'apia-ads-secret-key-2024' }
            });
            
            if (!response.ok) {
                throw new Error('Failed to fetch ads for all positions');
            }
            
            const allAdsData = await response.json();
            const validAds = allAdsData.positions;
            
            if (validAds && validAds.length > 0) {
                const changedPositions = [];
                
                // Verificar qué posiciones cambiaron
                for (const positionData of validAds) {
                    // positionData ES el anuncio completo, no tiene .ad
                    if (this._hasAdChanged(positionData.position, positionData)) {
                        changedPositions.push(positionData);
                        // Actualizar cache
                        this.lastAdsCache.set(positionData.position, positionData);
                    }
                }
                
                // Solo emitir si hay cambios
                if (changedPositions.length > 0) {
                    io.emit('allAdsUpdate', {
                        positions: changedPositions,
                        timestamp: new Date().toISOString()
                    });
                    
                    // Logs solo en desarrollo
                    if (process.env.NODE_ENV === 'development') {
                        console.log(`📡 WebSocket Emit: allAdsUpdate`);
                        console.log(`   └─ Posiciones cambiadas: ${changedPositions.length} (${changedPositions.map(p => p.position).join(', ')})`);
                        changedPositions.forEach(pos => {
                            if (pos && pos.ad_id) {
                                const adType = pos.is_apia ? '🏢 APIA' : '💰 Pagado';
                                const adId = pos.ad_id ? pos.ad_id.substring(0, 8) : 'N/A';
                                console.log(`   └─ Pos ${pos.position}: ${adType} - ${pos.package_title || 'Sin título'} (ID: ${adId}...)`);
                            } else {
                                console.log(`   └─ Pos ${pos.position}: Sin anuncio`);
                            }
                        });
                    }
                } else {
                    if (process.env.NODE_ENV === 'development') {
                        console.log(`⏭️  No ad changes detected - skipping broadcast`);
                    }
                }
            }
        } catch (error) {
            console.error(`❌ Error broadcasting to all positions:`, error);
        }
    }

    /**
     * Iniciar broadcast automático cada minuto (solo si hay cambios)
     */
    startAutoBroadcast() {
        // Enviar inmediatamente
        this.broadcastToAllPositions();
        
        // Programar para cada minuto nuevo
        setInterval(() => {
            this.broadcastToAllPositions();
        }, 60000); // 60 segundos

        console.log('🚀 Auto-broadcast iniciado - enviando solo anuncios que cambiaron');
    }

    /**
     * Notificar cambio de paquete
     */
    notifyPackageChange(packageData) {
        io.emit('packageUpdate', {
            type: 'package_change',
            package: packageData,
            timestamp: new Date().toISOString()
        });
        
        if (process.env.NODE_ENV === 'development') {
            console.log(`📦 WebSocket Emit: packageUpdate`);
            console.log(`   └─ Paquete: ${packageData.title || 'N/A'} (ID: ${packageData.id?.substring(0, 8) || 'N/A'}...)`);
            console.log(`   └─ Tipo: ${packageData.type || 'package_change'}`);
        }
    }
}

export default new AdBroadcastService();