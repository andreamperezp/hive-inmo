import { DataTypes } from 'sequelize';

const ClientCreditModel = (sequelize) => {
    const ClientCredit = sequelize.define('ClientCredit', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        clientId: {
            type: DataTypes.UUID,
            allowNull: false
        },
        cancelledAdId: {
            type: DataTypes.UUID,
            allowNull: false
        },
        remainingMinutes: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        position: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        isUsed: {
            type: DataTypes.BOOLEAN,
            defaultValue: false
        },
        usedInAdId: {
            type: DataTypes.UUID,
            allowNull: true
        }
    }, {
        tableName: 'client_credits',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    });

    return ClientCredit;
};

export default ClientCreditModel;