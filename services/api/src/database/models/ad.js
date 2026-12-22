import { DataTypes } from 'sequelize';

// Etapa 3: anuncios de intercambio cargados por el equipo de hive desde el panel.
export default (sequelize) => {
  const Ad = sequelize.define('Ad', {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true, allowNull: false },
    placement: {
      type: DataTypes.STRING(20),
      allowNull: false,
      validate: { isIn: [['feed', 'sidebar']] }
    },
    advertiser: { type: DataTypes.STRING(120), allowNull: false },
    body: { type: DataTypes.TEXT, allowNull: true },
    title: { type: DataTypes.STRING(120), allowNull: false },
    ctaText: { type: DataTypes.STRING(40), allowNull: false, defaultValue: 'Ver más', field: 'cta_text' },
    linkUrl: { type: DataTypes.STRING(512), allowNull: false, field: 'link_url' },
    imageUrl: { type: DataTypes.STRING(512), allowNull: false, field: 'image_url' },
    startsAt: { type: DataTypes.DATEONLY, allowNull: false, field: 'starts_at' },
    endsAt: { type: DataTypes.DATEONLY, allowNull: false, field: 'ends_at' },
    paused: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    impressions: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    clicks: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    createdBy: { type: DataTypes.UUID, allowNull: true, field: 'created_by' }
  }, {
    tableName: 'ads',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  });


  return Ad;
};
