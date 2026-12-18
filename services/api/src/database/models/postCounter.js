import { DataTypes } from 'sequelize';

const PostCounterModel = (sequelize) => {
    const PostCounter = sequelize.define('PostCounter', {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        prefix: {
            type: DataTypes.STRING(3),
            allowNull: false,
            unique: true
        },
        currentNumber: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0
        }
    }, {
        tableName: 'post_counters',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    });

    return PostCounter;
};

export default PostCounterModel;