# hive Ads Microservice - Integración Frontend

## 🌐 Visión General

Guía completa para integrar el microservicio de anuncios simplificado con aplicaciones frontend.

### 🎯 Características de Integración
- **API REST simple**: 23 endpoints bien documentados
- **Sin autenticación**: Identificación por `clientId` en body
- **Respuestas consistentes**: Formato JSON estandarizado
- **Manejo de errores**: Códigos HTTP específicos con detalles
- **Validación en tiempo real**: Verificación de capacidad instantánea

---

## 🚀 Configuración Inicial

### Variables de Entorno
```javascript
// .env
VITE_ADS_API_URL=http://localhost:3003/api/v1
VITE_ADS_API_VERSION=1
VITE_CLIENT_ID=550e8400-e29b-41d4-a716-446655440001
```

### Cliente HTTP Base
```javascript
// services/adsApiClient.js
import axios from 'axios';

const adsApiClient = axios.create({
    baseURL: import.meta.env.VITE_ADS_API_URL,
    timeout: 10000,
    headers: {
        'Content-Type': 'application/json'
    }
});

// Interceptor para agregar clientId automáticamente
adsApiClient.interceptors.request.use((config) => {
    if (['post', 'put', 'patch', 'delete'].includes(config.method)) {
        config.data = {
            ...config.data,
            clientId: import.meta.env.VITE_CLIENT_ID
        };
    }
    return config;
});

// Interceptor para manejo de errores
adsApiClient.interceptors.response.use(
    (response) => response,
    (error) => {
        console.error('API Error:', error.response?.data || error.message);
        return Promise.reject(error);
    }
);

export default adsApiClient;
```

---

## 📝 Servicios de Anuncios

### 1. **Servicio Principal de Anuncios**
```javascript
// services/adService.js
import adsApiClient from './adsApiClient.js';

class AdService {
    /**
     * Crear nuevo anuncio
     */
    async createAd(adData) {
        try {
            const response = await adsApiClient.post('/user/ads', adData);
            return response.data;
        } catch (error) {
            if (error.response?.status === 409) {
                // Capacidad insuficiente
                throw new Error('INSUFFICIENT_CAPACITY', { 
                    cause: error.response.data 
                });
            }
            throw error;
        }
    }

    /**
     * Listar mis anuncios
     */
    async getMyAds(filters = {}, pagination = {}) {
        const params = new URLSearchParams({
            clientId: import.meta.env.VITE_CLIENT_ID,
            page: pagination.page || 1,
            limit: pagination.limit || 10,
            ...filters
        });

        const response = await adsApiClient.get(`/user/ads?${params}`);
        return response.data;
    }

    /**
     * Obtener anuncio específico
     */
    async getAdById(adId) {
        const params = new URLSearchParams({
            clientId: import.meta.env.VITE_CLIENT_ID
        });

        const response = await adsApiClient.get(`/user/ads/${adId}?${params}`);
        return response.data.ad;
    }

    /**
     * Actualizar anuncio
     */
    async updateAd(adId, updateData) {
        const response = await adsApiClient.put(`/user/ads/${adId}`, updateData);
        return response.data;
    }

    /**
     * Pausar/reanudar anuncio
     */
    async toggleAd(adId) {
        const response = await adsApiClient.patch(`/user/ads/${adId}/toggle`);
        return response.data;
    }

    /**
     * Eliminar anuncio
     */
    async deleteAd(adId) {
        const response = await adsApiClient.delete(`/user/ads/${adId}`);
        return response.data;
    }

    /**
     * Obtener estadísticas
     */
    async getAdStats(adId) {
        const params = new URLSearchParams({
            clientId: import.meta.env.VITE_CLIENT_ID
        });

        const response = await adsApiClient.get(`/user/ads/${adId}/stats?${params}`);
        return response.data.stats;
    }

    /**
     * Verificar disponibilidad de fechas
     */
    async checkDateAvailability(position, dailyMinutes, startDate, endDate) {
        const params = new URLSearchParams({
            position,
            dailyMinutes,
            startDate,
            endDate
        });

        const response = await adsApiClient.get(`/user/ads/availability?${params}`);
        return response.data;
    }
}

export default new AdService();
```

### 2. **Servicio de Precios**
```javascript
// services/pricingService.js
import adsApiClient from './adsApiClient.js';

class PricingService {
    /**
     * Calcular precio de anuncio
     */
    async calculatePrice(position, dailyMinutes, contractDays) {
        const response = await adsApiClient.post('/pricing/calculate', {
            position,
            dailyMinutes,
            contractDays
        });
        return response.data.pricing;
    }

    /**
     * Obtener tarifas por posición
     */
    async getPositionPrices() {
        const response = await adsApiClient.get('/pricing/positions');
        return response.data;
    }

    /**
     * Comparar precios entre posiciones
     */
    async comparePositions(dailyMinutes, contractDays) {
        const params = new URLSearchParams({
            dailyMinutes,
            contractDays
        });

        const response = await adsApiClient.get(`/pricing/compare?${params}`);
        return response.data;
    }

    /**
     * Simular precios
     */
    async simulatePrices(position, days) {
        const params = new URLSearchParams({ position, days });
        const response = await adsApiClient.get(`/pricing/simulator?${params}`);
        return response.data;
    }
}

export default new PricingService();
```

### 3. **Servicio de Reproducción**
```javascript
// services/playbackService.js
import adsApiClient from './adsApiClient.js';

class PlaybackService {
    /**
     * Obtener anuncios actuales
     */
    async getCurrentAds() {
        const response = await adsApiClient.get('/ads/current');
        return response.data;
    }

    /**
     * Obtener anuncio actual por posición
     */
    async getCurrentAdByPosition(position) {
        const response = await adsApiClient.get(`/ads/position/${position}/current`);
        return response.data;
    }

    /**
     * Obtener próximo anuncio
     */
    async getNextAdByPosition(position) {
        const response = await adsApiClient.get(`/ads/position/${position}/next`);
        return response.data;
    }

    /**
     * Obtener programación del día
     */
    async getDaySchedule(date, position = null) {
        const params = new URLSearchParams();
        if (date) params.append('date', date);
        if (position) params.append('position', position);

        const response = await adsApiClient.get(`/ads/schedule?${params}`);
        return response.data;
    }
}

export default new PlaybackService();
```

---

## 🎨 Componentes React

### 1. **Formulario de Creación de Anuncio**
```jsx
// components/CreateAdForm.jsx
import React, { useState, useEffect } from 'react';
import { DatePicker } from 'react-datepicker';
import adService from '../services/adService.js';
import pricingService from '../services/pricingService.js';

const CreateAdForm = ({ onSuccess, onError }) => {
    const [formData, setFormData] = useState({
        title: '',
        assetFile: null,
        clickUrl: '',
        position: 1,
        dailyMinutes: 80,
        contractDays: 30,
        startDate: new Date()
    });

    const [pricing, setPricing] = useState(null);
    const [unavailableDates, setUnavailableDates] = useState([]);
    const [loading, setLoading] = useState(false);

    // Calcular precio en tiempo real
    useEffect(() => {
        const calculatePrice = async () => {
            try {
                const result = await pricingService.calculatePrice(
                    formData.position,
                    formData.dailyMinutes,
                    formData.contractDays
                );
                setPricing(result);
            } catch (error) {
                console.error('Error calculating price:', error);
            }
        };

        calculatePrice();
    }, [formData.position, formData.dailyMinutes, formData.contractDays]);

    // Verificar disponibilidad de fechas
    useEffect(() => {
        const checkAvailability = async () => {
            if (!formData.startDate) return;

            try {
                const endDate = new Date(formData.startDate);
                endDate.setDate(endDate.getDate() + formData.contractDays - 1);

                const availability = await adService.checkDateAvailability(
                    formData.position,
                    formData.dailyMinutes,
                    formData.startDate.toISOString().split('T')[0],
                    endDate.toISOString().split('T')[0]
                );

                setUnavailableDates(availability.unavailableDates.map(d => new Date(d)));
            } catch (error) {
                console.error('Error checking availability:', error);
            }
        };

        checkAvailability();
    }, [formData.position, formData.dailyMinutes, formData.startDate, formData.contractDays]);

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
                setFormData(prev => ({
                    ...prev,
                    assetFile: e.target.result
                }));
            };
            reader.readAsDataURL(file);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);

        try {
            const result = await adService.createAd({
                ...formData,
                startDate: formData.startDate.toISOString().split('T')[0]
            });

            onSuccess?.(result);
        } catch (error) {
            if (error.message === 'INSUFFICIENT_CAPACITY') {
                onError?.({
                    type: 'capacity',
                    details: error.cause.details
                });
            } else {
                onError?.({
                    type: 'general',
                    message: error.message
                });
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="create-ad-form">
            <div className="form-group">
                <label>Título del Anuncio</label>
                <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                    maxLength={255}
                    required
                />
            </div>

            <div className="form-group">
                <label>Archivo de Imagen/GIF</label>
                <input
                    type="file"
                    accept="image/jpeg,image/png,image/gif"
                    onChange={handleFileChange}
                    required
                />
                <small>Máximo 100MB. Solo JPEG, PNG, GIF.</small>
            </div>

            <div className="form-group">
                <label>URL de Destino (Opcional)</label>
                <input
                    type="url"
                    value={formData.clickUrl}
                    onChange={(e) => setFormData(prev => ({ ...prev, clickUrl: e.target.value }))}
                />
            </div>

            <div className="form-row">
                <div className="form-group">
                    <label>Posición</label>
                    <select
                        value={formData.position}
                        onChange={(e) => setFormData(prev => ({ ...prev, position: parseInt(e.target.value) }))}
                    >
                        <option value={1}>Posición 1 - Premium ($10.00/min)</option>
                        <option value={2}>Posición 2 - Estándar ($9.17/min)</option>
                        <option value={3}>Posición 3 - Económica ($7.50/min)</option>
                        <option value={4}>Posición 4 - Básica ($6.67/min)</option>
                    </select>
                </div>

                <div className="form-group">
                    <label>Minutos Diarios</label>
                    <select
                        value={formData.dailyMinutes}
                        onChange={(e) => setFormData(prev => ({ ...prev, dailyMinutes: parseInt(e.target.value) }))}
                    >
                        <option value={80}>80 minutos (20 por franja)</option>
                        <option value={160}>160 minutos (40 por franja)</option>
                        <option value={240}>240 minutos (60 por franja)</option>
                        <option value={320}>320 minutos (80 por franja)</option>
                        <option value={400}>400 minutos (100 por franja)</option>
                    </select>
                </div>
            </div>

            <div className="form-row">
                <div className="form-group">
                    <label>Días de Contrato</label>
                    <input
                        type="number"
                        min={1}
                        max={365}
                        value={formData.contractDays}
                        onChange={(e) => setFormData(prev => ({ ...prev, contractDays: parseInt(e.target.value) }))}
                    />
                </div>

                <div className="form-group">
                    <label>Fecha de Inicio</label>
                    <DatePicker
                        selected={formData.startDate}
                        onChange={(date) => setFormData(prev => ({ ...prev, startDate: date }))}
                        excludeDates={unavailableDates}
                        minDate={new Date()}
                        dateFormat="yyyy-MM-dd"
                    />
                    {unavailableDates.length > 0 && (
                        <small className="warning">
                            {unavailableDates.length} fechas no disponibles en el rango
                        </small>
                    )}
                </div>
            </div>

            {pricing && (
                <div className="pricing-preview">
                    <h3>Resumen de Precios</h3>
                    <div className="price-breakdown">
                        <p><strong>Precio por minuto:</strong> ${pricing.pricePerMinute}</p>
                        <p><strong>Precio diario:</strong> ${pricing.dailyPrice}</p>
                        <p><strong>Precio total:</strong> ${pricing.totalPrice}</p>
                        <p><small>{pricing.breakdown.calculation}</small></p>
                    </div>
                </div>
            )}

            <button 
                type="submit" 
                disabled={loading || unavailableDates.length > 0}
                className="submit-button"
            >
                {loading ? 'Creando...' : `Crear Anuncio - $${pricing?.totalPrice || 0}`}
            </button>
        </form>
    );
};

export default CreateAdForm;
```

### 2. **Lista de Anuncios**
```jsx
// components/AdList.jsx
import React, { useState, useEffect } from 'react';
import adService from '../services/adService.js';

const AdList = () => {
    const [ads, setAds] = useState([]);
    const [pagination, setPagination] = useState({});
    const [filters, setFilters] = useState({
        status: '',
        paymentStatus: ''
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadAds();
    }, [filters]);

    const loadAds = async (page = 1) => {
        setLoading(true);
        try {
            const result = await adService.getMyAds(filters, { page, limit: 10 });
            setAds(result.data);
            setPagination(result.pagination);
        } catch (error) {
            console.error('Error loading ads:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleToggle = async (adId) => {
        try {
            await adService.toggleAd(adId);
            loadAds(pagination.page); // Recargar página actual
        } catch (error) {
            console.error('Error toggling ad:', error);
        }
    };

    const handleDelete = async (adId) => {
        if (confirm('¿Estás seguro de eliminar este anuncio?')) {
            try {
                await adService.deleteAd(adId);
                loadAds(pagination.page);
            } catch (error) {
                console.error('Error deleting ad:', error);
            }
        }
    };

    return (
        <div className="ad-list">
            <div className="filters">
                <select
                    value={filters.status}
                    onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value }))}
                >
                    <option value="">Todos los estados</option>
                    <option value="active">Activo</option>
                    <option value="expired">Expirado</option>
                    <option value="blocked">Bloqueado</option>
                    <option value="cancelled">Cancelado</option>
                </select>

                <select
                    value={filters.paymentStatus}
                    onChange={(e) => setFilters(prev => ({ ...prev, paymentStatus: e.target.value }))}
                >
                    <option value="">Todos los pagos</option>
                    <option value="pending">Pendiente</option>
                    <option value="paid">Pagado</option>
                    <option value="failed">Fallido</option>
                    <option value="refunded">Reembolsado</option>
                </select>
            </div>

            {loading ? (
                <div className="loading">Cargando anuncios...</div>
            ) : (
                <>
                    <div className="ads-grid">
                        {ads.map(ad => (
                            <div key={ad.id} className="ad-card">
                                <div className="ad-header">
                                    <h3>{ad.title}</h3>
                                    <span className={`status ${ad.status}`}>
                                        {ad.status}
                                    </span>
                                </div>

                                <div className="ad-details">
                                    <p><strong>Posición:</strong> {ad.position}</p>
                                    <p><strong>Minutos diarios:</strong> {ad.dailyMinutes}</p>
                                    <p><strong>Estado de pago:</strong> {ad.paymentStatus}</p>
                                    <p><strong>Expira:</strong> {new Date(ad.expiresAt).toLocaleDateString()}</p>
                                </div>

                                <div className="ad-actions">
                                    <button
                                        onClick={() => handleToggle(ad.id)}
                                        className={ad.isPaused ? 'resume' : 'pause'}
                                    >
                                        {ad.isPaused ? 'Reanudar' : 'Pausar'}
                                    </button>
                                    
                                    <button
                                        onClick={() => handleDelete(ad.id)}
                                        className="delete"
                                    >
                                        Eliminar
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>

                    {pagination.pages > 1 && (
                        <div className="pagination">
                            {Array.from({ length: pagination.pages }, (_, i) => i + 1).map(page => (
                                <button
                                    key={page}
                                    onClick={() => loadAds(page)}
                                    className={page === pagination.page ? 'active' : ''}
                                >
                                    {page}
                                </button>
                            ))}
                        </div>
                    )}
                </>
            )}
        </div>
    );
};

export default AdList;
```

### 3. **Reproductor de Anuncios**
```jsx
// components/AdPlayer.jsx
import React, { useState, useEffect } from 'react';
import playbackService from '../services/playbackService.js';

const AdPlayer = ({ position }) => {
    const [currentAd, setCurrentAd] = useState(null);
    const [nextAd, setNextAd] = useState(null);
    const [timeRemaining, setTimeRemaining] = useState(60);

    useEffect(() => {
        loadCurrentAd();
        loadNextAd();

        // Actualizar cada minuto
        const interval = setInterval(() => {
            loadCurrentAd();
            loadNextAd();
        }, 60000);

        // Countdown cada segundo
        const countdown = setInterval(() => {
            setTimeRemaining(prev => {
                if (prev <= 1) {
                    return 60; // Reset al minuto
                }
                return prev - 1;
            });
        }, 1000);

        return () => {
            clearInterval(interval);
            clearInterval(countdown);
        };
    }, [position]);

    const loadCurrentAd = async () => {
        try {
            const result = await playbackService.getCurrentAdByPosition(position);
            setCurrentAd(result.currentAd);
        } catch (error) {
            console.error('Error loading current ad:', error);
            setCurrentAd(null);
        }
    };

    const loadNextAd = async () => {
        try {
            const result = await playbackService.getNextAdByPosition(position);
            setNextAd(result.nextAd);
        } catch (error) {
            console.error('Error loading next ad:', error);
            setNextAd(null);
        }
    };

    const handleAdClick = () => {
        if (currentAd?.clickUrl) {
            window.open(currentAd.clickUrl, '_blank');
        }
    };

    return (
        <div className="ad-player" data-position={position}>
            <div className="ad-header">
                <span className="position-label">Posición {position}</span>
                <span className="time-remaining">{timeRemaining}s</span>
            </div>

            <div className="ad-content">
                {currentAd ? (
                    <div 
                        className="current-ad"
                        onClick={handleAdClick}
                        style={{ cursor: currentAd.clickUrl ? 'pointer' : 'default' }}
                    >
                        <img 
                            src={currentAd.assetUrl} 
                            alt={currentAd.title}
                            className="ad-image"
                        />
                        <div className="ad-overlay">
                            <h4>{currentAd.title}</h4>
                        </div>
                    </div>
                ) : (
                    <div className="no-ad">
                        <p>No hay anuncio programado</p>
                        <small>Mostrando contenido hive</small>
                    </div>
                )}
            </div>

            {nextAd && (
                <div className="next-ad-preview">
                    <small>Próximo: {nextAd.title} en {nextAd.minutesUntil} min</small>
                </div>
            )}
        </div>
    );
};

export default AdPlayer;
```

---

## 🎯 Hooks Personalizados

### 1. **Hook para Gestión de Anuncios**
```javascript
// hooks/useAds.js
import { useState, useEffect } from 'react';
import adService from '../services/adService.js';

export const useAds = (filters = {}, autoRefresh = false) => {
    const [ads, setAds] = useState([]);
    const [pagination, setPagination] = useState({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const loadAds = async (page = 1) => {
        setLoading(true);
        setError(null);
        
        try {
            const result = await adService.getMyAds(filters, { page, limit: 10 });
            setAds(result.data);
            setPagination(result.pagination);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadAds();
    }, [JSON.stringify(filters)]);

    useEffect(() => {
        if (autoRefresh) {
            const interval = setInterval(() => {
                loadAds(pagination.page || 1);
            }, 30000); // Refresh cada 30 segundos

            return () => clearInterval(interval);
        }
    }, [autoRefresh, pagination.page]);

    return {
        ads,
        pagination,
        loading,
        error,
        loadAds,
        refresh: () => loadAds(pagination.page || 1)
    };
};
```

### 2. **Hook para Precios en Tiempo Real**
```javascript
// hooks/usePricing.js
import { useState, useEffect } from 'react';
import pricingService from '../services/pricingService.js';

export const usePricing = (position, dailyMinutes, contractDays) => {
    const [pricing, setPricing] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (!position || !dailyMinutes || !contractDays) {
            setPricing(null);
            return;
        }

        const calculatePrice = async () => {
            setLoading(true);
            setError(null);

            try {
                const result = await pricingService.calculatePrice(
                    position,
                    dailyMinutes,
                    contractDays
                );
                setPricing(result);
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        calculatePrice();
    }, [position, dailyMinutes, contractDays]);

    return { pricing, loading, error };
};
```

### 3. **Hook para Disponibilidad de Fechas**
```javascript
// hooks/useDateAvailability.js
import { useState, useEffect } from 'react';
import adService from '../services/adService.js';

export const useDateAvailability = (position, dailyMinutes, startDate, contractDays) => {
    const [unavailableDates, setUnavailableDates] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (!position || !dailyMinutes || !startDate || !contractDays) {
            setUnavailableDates([]);
            return;
        }

        const checkAvailability = async () => {
            setLoading(true);
            setError(null);

            try {
                const endDate = new Date(startDate);
                endDate.setDate(endDate.getDate() + contractDays - 1);

                const result = await adService.checkDateAvailability(
                    position,
                    dailyMinutes,
                    startDate.toISOString().split('T')[0],
                    endDate.toISOString().split('T')[0]
                );

                setUnavailableDates(result.unavailableDates.map(d => new Date(d)));
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        checkAvailability();
    }, [position, dailyMinutes, startDate, contractDays]);

    return { unavailableDates, loading, error };
};
```

---

## 🚨 Manejo de Errores

### Componente de Error Global
```jsx
// components/ErrorHandler.jsx
import React from 'react';

const ErrorHandler = ({ error, onRetry, onDismiss }) => {
    const getErrorMessage = (error) => {
        if (error.response?.status === 409) {
            return {
                title: 'Capacidad Insuficiente',
                message: 'No hay suficientes slots disponibles para las fechas seleccionadas.',
                suggestions: error.response.data.details?.suggestions || []
            };
        }

        if (error.response?.status === 422) {
            return {
                title: 'Error de Validación',
                message: 'Los datos enviados no son válidos.',
                details: error.response.data.details || []
            };
        }

        return {
            title: 'Error Inesperado',
            message: error.message || 'Ha ocurrido un error inesperado.',
            details: []
        };
    };

    const errorInfo = getErrorMessage(error);

    return (
        <div className="error-handler">
            <div className="error-content">
                <h3>{errorInfo.title}</h3>
                <p>{errorInfo.message}</p>
                
                {errorInfo.suggestions?.length > 0 && (
                    <div className="suggestions">
                        <h4>Sugerencias:</h4>
                        <ul>
                            {errorInfo.suggestions.map((suggestion, index) => (
                                <li key={index}>{suggestion}</li>
                            ))}
                        </ul>
                    </div>
                )}

                {errorInfo.details?.length > 0 && (
                    <div className="details">
                        <h4>Detalles:</h4>
                        <ul>
                            {errorInfo.details.map((detail, index) => (
                                <li key={index}>{detail}</li>
                            ))}
                        </ul>
                    </div>
                )}

                <div className="error-actions">
                    {onRetry && (
                        <button onClick={onRetry} className="retry-button">
                            Reintentar
                        </button>
                    )}
                    <button onClick={onDismiss} className="dismiss-button">
                        Cerrar
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ErrorHandler;
```

---

## 📱 Responsive Design

### CSS para Componentes
```css
/* styles/ads.css */
.create-ad-form {
    max-width: 800px;
    margin: 0 auto;
    padding: 2rem;
}

.form-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 1rem;
}

@media (max-width: 768px) {
    .form-row {
        grid-template-columns: 1fr;
    }
}

.ads-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
    gap: 1rem;
    padding: 1rem;
}

.ad-card {
    border: 1px solid #ddd;
    border-radius: 8px;
    padding: 1rem;
    background: white;
    box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.ad-player {
    position: relative;
    width: 100%;
    max-width: 400px;
    aspect-ratio: 1;
    border: 2px solid #333;
    border-radius: 8px;
    overflow: hidden;
}

.ad-image {
    width: 100%;
    height: 100%;
    object-fit: cover;
}

.pricing-preview {
    background: #f5f5f5;
    padding: 1rem;
    border-radius: 4px;
    margin: 1rem 0;
}

.error-handler {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0,0,0,0.5);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1000;
}

.error-content {
    background: white;
    padding: 2rem;
    border-radius: 8px;
    max-width: 500px;
    width: 90%;
}
```

---

## 🔄 Estado Global (Context)

### Context para Anuncios
```jsx
// context/AdsContext.jsx
import React, { createContext, useContext, useReducer } from 'react';

const AdsContext = createContext();

const adsReducer = (state, action) => {
    switch (action.type) {
        case 'SET_ADS':
            return { ...state, ads: action.payload };
        case 'ADD_AD':
            return { ...state, ads: [action.payload, ...state.ads] };
        case 'UPDATE_AD':
            return {
                ...state,
                ads: state.ads.map(ad => 
                    ad.id === action.payload.id ? action.payload : ad
                )
            };
        case 'DELETE_AD':
            return {
                ...state,
                ads: state.ads.filter(ad => ad.id !== action.payload)
            };
        case 'SET_LOADING':
            return { ...state, loading: action.payload };
        case 'SET_ERROR':
            return { ...state, error: action.payload };
        default:
            return state;
    }
};

export const AdsProvider = ({ children }) => {
    const [state, dispatch] = useReducer(adsReducer, {
        ads: [],
        loading: false,
        error: null
    });

    return (
        <AdsContext.Provider value={{ state, dispatch }}>
            {children}
        </AdsContext.Provider>
    );
};

export const useAdsContext = () => {
    const context = useContext(AdsContext);
    if (!context) {
        throw new Error('useAdsContext must be used within AdsProvider');
    }
    return context;
};
```

---

## 🚀 Optimizaciones

### 1. **Cache de Datos**
```javascript
// utils/cache.js
class ApiCache {
    constructor(ttl = 300000) { // 5 minutos por defecto
        this.cache = new Map();
        this.ttl = ttl;
    }

    set(key, data) {
        this.cache.set(key, {
            data,
            timestamp: Date.now()
        });
    }

    get(key) {
        const item = this.cache.get(key);
        if (!item) return null;

        if (Date.now() - item.timestamp > this.ttl) {
            this.cache.delete(key);
            return null;
        }

        return item.data;
    }

    clear() {
        this.cache.clear();
    }
}

export const apiCache = new ApiCache();
```

### 2. **Debounce para Búsquedas**
```javascript
// hooks/useDebounce.js
import { useState, useEffect } from 'react';

export const useDebounce = (value, delay) => {
    const [debouncedValue, setDebouncedValue] = useState(value);

    useEffect(() => {
        const handler = setTimeout(() => {
            setDebouncedValue(value);
        }, delay);

        return () => {
            clearTimeout(handler);
        };
    }, [value, delay]);

    return debouncedValue;
};
```

### 3. **Lazy Loading de Componentes**
```jsx
// Lazy loading para componentes pesados
import { lazy, Suspense } from 'react';

const AdStats = lazy(() => import('./components/AdStats.jsx'));
const AdPlayer = lazy(() => import('./components/AdPlayer.jsx'));

const App = () => {
    return (
        <div>
            <Suspense fallback={<div>Cargando...</div>}>
                <AdStats />
                <AdPlayer position={1} />
            </Suspense>
        </div>
    );
};
```

Esta guía de integración frontend proporciona todo lo necesario para implementar una interfaz completa y robusta con el microservicio hive Ads simplificado.