// Proxy opcional hacia un backend remoto (ej. el entorno de prueba).
// Si API_PROXY_TARGET está definido, el navegador llama a /api/v1 en el mismo
// origen (localhost) y Next.js reenvía al backend. Así se evitan CORS y las
// cookies SameSite=Strict quedan en localhost.
const API_PROXY_TARGET = process.env.API_PROXY_TARGET?.replace(/\/$/, "");

/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    if (!API_PROXY_TARGET) return [];
    return [
      { source: "/api/v1/:path*", destination: `${API_PROXY_TARGET}/api/v1/:path*` },
      { source: "/api/chat-notification/:path*", destination: `${API_PROXY_TARGET}/api/chat-notification/:path*` },
    ];
  },

  sassOptions: {
    additionalData: `@use "src/styles/_variables.scss" as *;`,
    // Evita avisos de deprecación de Sass en consola (en Windows PowerShell se muestran como error)
    silenceDeprecations: ["import", "legacy-js-api", "mixed-decls", "global-builtin", "color-functions"],
    quietDeps: true,
  },
  
  experimental: {
    serverActions: {
      bodySizeLimit: '100mb'
    },
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**.amazonaws.com',
        pathname: '/**',
      },
      // Entorno de prueba: archivos en Cloudflare R2 e imágenes demo de Unsplash
      { protocol: 'https', hostname: '**.r2.dev', pathname: '/**' },
      { protocol: 'https', hostname: 'images.unsplash.com', pathname: '/**' },
      // Imágenes propias de hive servidas por la misma web (imagen genérica, banners)
      { protocol: 'http', hostname: 'localhost', pathname: '/images/**' },
      // Backend local con STORAGE_DRIVER=local
      { protocol: 'http', hostname: 'localhost', port: '3001', pathname: '/api/v1/uploads/**' },
      { protocol: 'http', hostname: '127.0.0.1', port: '3001', pathname: '/api/v1/uploads/**' },
    ],
  },
  webpack(config) {
    const fileLoaderRule = config.module.rules.find((rule) =>
      rule.test?.test?.('.svg'),
    )

    config.module.rules.push(
      {
        ...fileLoaderRule,
        test: /\.svg$/i,
        resourceQuery: /url/,
      },
      {
        test: /\.svg$/i,
        issuer: fileLoaderRule.issuer,
        resourceQuery: { not: [...fileLoaderRule.resourceQuery.not, /url/] },
        use: ['@svgr/webpack'],
      },
    )

    fileLoaderRule.exclude = /\.svg$/i

    return config
  }
};

export default nextConfig;

