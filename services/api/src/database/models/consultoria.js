import { DataTypes } from 'sequelize';

const ConsultoriaModel = (sequelize) => {
    const Consultoria = sequelize.define('Consultoria', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        firstName: {
            type: DataTypes.STRING(100),
            allowNull: false,
            field: 'first_name',
            validate: {
                len: [1, 100]
            }
        },
        lastName: {
            type: DataTypes.STRING(100),
            allowNull: false,
            field: 'last_name',
            validate: {
                len: [1, 100]
            }
        },
        email: {
            type: DataTypes.STRING(255),
            allowNull: false,
            validate: {
                isEmail: true,
                len: [1, 255]
            }
        },
        phone: {
            type: DataTypes.STRING(20),
            allowNull: true,
            validate: {
                len: [1, 20]
            }
        },
        industry: {
            type: DataTypes.STRING(100),
            allowNull: true,
            validate: {
                len: [1, 100]
            }
        },
        company: {
            type: DataTypes.STRING(255),
            allowNull: true,
            validate: {
                len: [1, 255]
            }
        },
        consultationType: {
            type: DataTypes.ENUM('Facturacion electronica', 'Contabilidad', 'Recursos Humanos', 'Impuestos', 'Legal', 'Otros'),
            allowNull: false,
            field: 'consultation_type'
        },
        message: {
            type: DataTypes.TEXT,
            allowNull: false,
            validate: {
                len: [1, 5000]
            }
        },
        contactByPhone: {
            type: DataTypes.BOOLEAN,
            defaultValue: false,
            field: 'contact_by_phone'
        },
        userId: {
            type: DataTypes.UUID,
            allowNull: false,
            field: 'user_id'
        }
    }, {
        tableName: 'consultorias',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    });

    return Consultoria;
};

export default ConsultoriaModel;