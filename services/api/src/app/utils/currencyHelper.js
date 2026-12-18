/**
 * Formatear moneda según código ISO
 */
export const formatCurrency = (amount, currency = 'ARS') => {
    const formats = {
        ARS: new Intl.NumberFormat('es-AR', { 
            style: 'currency', 
            currency: 'ARS' 
        }),
        USD: new Intl.NumberFormat('en-US', { 
            style: 'currency', 
            currency: 'USD' 
        })
    };
    
    return formats[currency]?.format(amount) || `${currency} ${amount}`;
};

/**
 * Validar código de moneda
 */
export const isValidCurrency = (currency) => {
    const validCurrencies = ['ARS', 'USD'];
    return validCurrencies.includes(currency);
};

/**
 * Convertir moneda (placeholder para futura integración con API de cambio)
 */
export const convertCurrency = async (amount, fromCurrency, toCurrency) => {
    if (fromCurrency === toCurrency) {
        return { amount, rate: 1 };
    }
    
    // TODO: Integrar con API de tipo de cambio
    // Por ahora retornar sin conversión
    return { 
        amount, 
        rate: 1,
        note: 'Currency conversion not implemented yet'
    };
};
