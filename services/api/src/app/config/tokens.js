// Token configuration - read once at startup
export const TOKEN_CONFIG = {
    ACCESS_TOKEN_SECRET: process.env.ACCESS_TOKEN_SECRET || process.env.SECRET_JWT_KEY,
    REFRESH_TOKEN_SECRET: process.env.REFRESH_TOKEN_SECRET || process.env.SECRET_JWT_KEY,
    ACCESS_TOKEN_EXPIRES_IN: '1d',
    REFRESH_TOKEN_EXPIRES_IN: '7d',
    REFRESH_TOKEN_EXPIRES_MS: 7 * 24 * 60 * 60 * 1000, // 7 days in milliseconds

    // Email tokens configuration
    EMAIL_VERIFICATION_EXPIRES_MS: 7 * 24 * 60 * 60 * 1000, // 7 days (matches invitation)
    PASSWORD_RESET_EXPIRES_MS: 60 * 60 * 1000, // 1 hour
    PASSWORD_RESET_COOLDOWN_MS: 60 * 60 * 1000 // 1 hour
};

// Validate configuration
if (!TOKEN_CONFIG.ACCESS_TOKEN_SECRET || !TOKEN_CONFIG.REFRESH_TOKEN_SECRET) {
    throw new Error('Token secrets not configured. Set ACCESS_TOKEN_SECRET and REFRESH_TOKEN_SECRET environment variables.');
}