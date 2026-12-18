import fs from 'fs';
import path from 'path';

// Cache para los archivos CSS
const cssCache = new Map();

/**
 * Cargar archivo CSS con cache
 */
export const loadCSS = (filename) => {
    if (cssCache.has(filename)) {
        return cssCache.get(filename);
    }
    
    const cssPath = path.join(process.cwd(), 'src/app/mails/styles', filename);
    const cssContent = fs.readFileSync(cssPath, 'utf8');
    
    cssCache.set(filename, cssContent);
    return cssContent;
};

/**
 * Cargar CSS base + específico
 */
export const loadTemplateCSS = (specificCSSFile) => {
    const baseCSS = loadCSS('baseTemplate.css');
    
    // Solo cargar CSS específico si el archivo existe
    try {
        const specificCSS = loadCSS(specificCSSFile);
        return `${baseCSS}\n${specificCSS}`;
    } catch (error) {
        // Si no existe archivo específico, solo retornar base
        return baseCSS;
    }
};

/**
 * Cargar CSS de autenticación
 */
export const loadAuthCSS = () => {
    return loadCSS('authTemplates.css');
};

/**
 * Limpiar cache (útil para desarrollo)
 */
export const clearCSSCache = () => {
    cssCache.clear();
};