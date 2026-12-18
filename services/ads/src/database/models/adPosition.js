import { DataTypes } from 'sequelize';

const AdPositionModel = (sequelize) => {
    const AdPosition = sequelize.define('AdPosition', {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        positionNumber: {
            type: DataTypes.INTEGER,
            allowNull: false,
            unique: true,
            comment: 'Número de posición (1, 2, 3, etc.)'
        },
        name: {
            type: DataTypes.STRING(100),
            allowNull: false,
            comment: 'Nombre descriptivo de la posición'
        },
        dimensions: {
            type: DataTypes.STRING(20),
            allowNull: false,
            comment: 'Dimensiones del anuncio (ej: 257x257, 393x524, 600x126)'
        },
        basePrice: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: false,
            defaultValue: 10.00,
            comment: 'Precio base por minuto para esta posición'
        },
        isActive: {
            type: DataTypes.BOOLEAN,
            defaultValue: true,
            comment: 'Si la posición está activa para mostrar anuncios'
        }
    }, {
        tableName: 'ad_positions',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    });

    return AdPosition;
};

export default AdPositionModel;
