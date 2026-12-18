import { DataTypes } from 'sequelize';

const UserCounterModel = (sequelize) => {
    const UserCounter = sequelize.define('UserCounter', {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        prefix: {
            type: DataTypes.STRING(3),
            allowNull: false,
            unique: true,
            comment: 'Prefijo de 3 letras (USR, USA, USB, etc.)'
        },
        currentNumber: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0,
            comment: 'Número actual del contador'
        },
        maxNumber: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 999,
            comment: 'Número máximo antes de cambiar prefijo'
        }
    }, {
        tableName: 'user_counters',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    });

    return UserCounter;
};

export default UserCounterModel;