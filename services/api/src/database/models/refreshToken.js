import bcrypt from 'bcrypt';

export default (sequelize, DataTypes) => {
    const RefreshToken = sequelize.define('RefreshToken', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        userId: {
            type: DataTypes.UUID,
            allowNull: false,
            field: 'user_id'
        },
        tokenHash: {
            type: DataTypes.STRING(255),
            allowNull: false,
            field: 'token_hash'
        },
        jti: {
            type: DataTypes.UUID,
            allowNull: false,
            unique: true
        },
        expiresAt: {
            type: DataTypes.DATE,
            allowNull: false,
            field: 'expires_at'
        },
        isRevoked: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: false,
            field: 'is_revoked'
        }
    }, {
        tableName: 'refresh_tokens',
        underscored: true,
        hooks: {
            beforeCreate: async (token) => {
                // Hash the token before storing
                if (token.tokenHash) {
                    const saltRounds = 12;
                    token.tokenHash = await bcrypt.hash(token.tokenHash, saltRounds);
                }
            }
        }
    });

    RefreshToken.prototype.validateToken = async function(plainToken) {
        return await bcrypt.compare(plainToken, this.tokenHash);
    };

    return RefreshToken;
};