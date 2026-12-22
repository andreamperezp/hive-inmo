import { DataTypes } from 'sequelize';

// Vistas y clics por anuncio y por día (para los números del mes en el panel).
export default (sequelize) => {
  const AdDailyStat = sequelize.define('AdDailyStat', {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true, allowNull: false },
    adId: { type: DataTypes.UUID, allowNull: false, field: 'ad_id' },
    day: { type: DataTypes.DATEONLY, allowNull: false },
    impressions: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    clicks: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 }
  }, {
    tableName: 'ad_daily_stats',
    underscored: true,
    timestamps: false,
    indexes: [{ unique: true, fields: ['ad_id', 'day'] }]
  });


  return AdDailyStat;
};
