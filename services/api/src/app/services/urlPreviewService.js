import axios from 'axios';
import * as cheerio from 'cheerio';

class UrlPreviewService {
    /**
     * Extraer metadatos de una URL
     */
    async getUrlPreview(url) {
        // Validar formato de URL
        let parsedUrl;
        try {
            parsedUrl = new URL(url);
        } catch (error) {
            throw new Error('Invalid URL format');
        }

        // Validar protocolo
        if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
            throw new Error('Only HTTP and HTTPS protocols are allowed');
        }

        // Validar que no sea localhost o IP privada
        const hostname = parsedUrl.hostname.toLowerCase();
        if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname.startsWith('192.168.') || hostname.startsWith('10.')) {
            throw new Error('Local URLs are not allowed');
        }

        // Detectar si es YouTube con video ID y usar API
        if (hostname.includes('youtube.com') || hostname.includes('youtu.be')) {
            const videoId = this._extractYouTubeId(url);
            if (videoId) {
                return await this._getYouTubePreview(url, parsedUrl, videoId);
            }
            // Si no hay video ID, hacer scraping normal
        }

        try {
            // Hacer request a la URL con headers de navegador
            const response = await axios.get(url, {
                timeout: 10000,
                maxContentLength: Infinity,
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
                    'Accept-Language': 'en-US,en;q=0.5'
                }
            });



            // Validar que sea HTML
            const contentType = response.headers['content-type'] || '';
            if (!contentType.includes('text/html')) {
                throw new Error('URL must return HTML content');
            }

            // Parsear HTML
            const $ = cheerio.load(response.data);

            // Extraer metadatos
            const metadata = {
                url: url,
                domain: parsedUrl.hostname,
                title: this._extractTitle($),
                description: this._extractDescription($),
                image: this._extractImage($, parsedUrl),
                favicon: this._extractFavicon($, parsedUrl)
            };

            return metadata;
        } catch (error) {
            if (error.code === 'ENOTFOUND') {
                throw new Error('URL not found');
            }
            if (error.code === 'ETIMEDOUT') {
                throw new Error('Request timeout');
            }
            if (error.response?.status === 404) {
                throw new Error('URL not found');
            }
            if (error.response?.status === 403) {
                throw new Error('Access forbidden');
            }
            throw new Error(error.message || 'Failed to fetch URL');
        }
    }

    /**
     * Extraer título
     */
    _extractTitle($) {
        return $('meta[property="og:title"]').attr('content') ||
               $('meta[name="twitter:title"]').attr('content') ||
               $('title').text() ||
               '';
    }

    /**
     * Extraer descripción
     */
    _extractDescription($) {
        return $('meta[property="og:description"]').attr('content') ||
               $('meta[name="twitter:description"]').attr('content') ||
               $('meta[name="description"]').attr('content') ||
               '';
    }

    /**
     * Extraer imagen
     */
    _extractImage($, baseUrl) {
        const imageUrl = $('meta[property="og:image"]').attr('content') ||
                        $('meta[name="twitter:image"]').attr('content') ||
                        '';
        
        if (!imageUrl) return null;
        
        try {
            return new URL(imageUrl, baseUrl).href;
        } catch {
            return null;
        }
    }

    /**
     * Extraer favicon
     */
    _extractFavicon($, baseUrl) {
        const faviconUrl = $('link[rel="icon"]').attr('href') ||
                          $('link[rel="shortcut icon"]').attr('href') ||
                          '/favicon.ico';

        try {
            return new URL(faviconUrl, baseUrl).href;
        } catch {
            return null;
        }
    }

    /**
     * Extraer preview de YouTube usando API v3
     */
    async _getYouTubePreview(url, parsedUrl, videoId) {
        try {
            const response = await axios.get('https://www.googleapis.com/youtube/v3/videos', {
                params: {
                    part: 'snippet',
                    id: videoId,
                    key: process.env.YOUTUBE_API_KEY || 'AIzaSyC6xO3nkMBWzzk3yRpX6bGBCikzFG02zts'
                }
            });

            if (!response.data.items || response.data.items.length === 0) {
                throw new Error('YouTube video not found');
            }

            const video = response.data.items[0].snippet;

            return {
                url,
                domain: parsedUrl.hostname,
                title: video.title,
                description: video.description.substring(0, 300),
                image: video.thumbnails.maxres?.url || video.thumbnails.high?.url || video.thumbnails.medium?.url,
                favicon: 'https://www.youtube.com/s/desktop/d743f786/img/favicon_144x144.png'
            };
        } catch (error) {
            if (error.response?.status === 403) {
                throw new Error('YouTube API quota exceeded');
            }
            throw new Error(error.message || 'Failed to fetch YouTube data');
        }
    }

    /**
     * Extraer video ID de URL de YouTube
     */
    _extractYouTubeId(url) {
        const patterns = [
            /(?:youtube\.com\/watch\?v=)([^&]+)/,
            /(?:youtube\.com\/embed\/)([^?]+)/,
            /(?:youtu\.be\/)([^?]+)/,
            /(?:youtube\.com\/v\/)([^?]+)/
        ];

        for (const pattern of patterns) {
            const match = url.match(pattern);
            if (match) return match[1];
        }

        return null;
    }
}

export default new UrlPreviewService();
