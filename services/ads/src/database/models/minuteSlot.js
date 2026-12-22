import { DataTypes } from 'sequelize';

const MinuteSlotModel = (sequelize) => {
    const MinuteSlot = sequelize.define('MinuteSlot', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        position: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        // Minuto del día (0-1439)
        minuteOfDay: {
            type: DataTypes.INTEGER,
            allowNull: false,
            validate: {
                min: 0,
                max: 1439
            }
        },
        // Franja horaria (1-4)
        timeSlot: {
            type: DataTypes.INTEGER,
            allowNull: false,
            validate: {
                min: 1,
                max: 4
            }
        },
        // Paquete asignado a este minuto
        packageId: {
            type: DataTypes.UUID,
            allowNull: true // null = minuto disponible para el anuncio propio de hive
        },
        // Fecha para la cual es válido este slot
        slotDate: {
            type: DataTypes.DATEONLY,
            allowNull: false
        },
        // Tipo de distribución (premium/standard)
        distributionType: {
            type: DataTypes.ENUM('premium', 'standard'),
            allowNull: false,
            defaultValue: 'standard'
        }
    }, {
        tableName: 'minute_slots',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        indexes: [
            {
                unique: true,
                fields: ['position', 'minute_of_day', 'slot_date']
            },
            {
                fields: ['time_slot', 'slot_date']
            },
            {
                fields: ['package_id']
            }
        ]
    });

    return MinuteSlot;
};

export default MinuteSlotModel;