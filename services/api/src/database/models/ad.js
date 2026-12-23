import { DataTypes } from 'sequelize';

// Anuncios de intercambio cargados por el equipo de hive desde el panel.
export default (sequelize) => {
  const Ad = sequelize.define('Ad', {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true, allowNull: false },
    placement: {
      type: DataTypes.STRING(20),
      allowNull: false,
      validate: { isIn: [['feed', 'left', 'right_top', 'right_bottom']] }
    },
    advertiser: { type: DataTypes.STRING(120), allowNull: false },
    body: { type: DataTypes.TEXT, allowNull: true },
    title: { type: DataTypes.STRING(120), allowNull: false },
    ctaText: { type: DataTypes.STRING(40), allowNull: false, defaultValue: 'Ver más', field: 'cta_text' },
    linkUrl: { type: DataTypes.STRING(512), allowNull: false, field: 'link_url' },
    imageUrl: { type: DataTypes.STRING(512), allowNull: false, field: 'image_url' },
    // Fecha y hora (los anuncios por defecto no tienen fechas)
    startsAt: { type: DataTypes.DATE, allowNull: true, field: 'starts_at' },
    endsAt: { type: DataTypes.DATE, allowNull: true, field: 'ends_at' },
    // Anuncio por defecto del espacio: se muestra cuando no hay otro vigente
    isDefault: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false, field: 'is_default' },
    // Solo en el anuncio por defecto del feed: cada cuántas publicaciones va un anuncio
    feedEvery: { type: DataTypes.INTEGER, allowNull: true, field: 'feed_every' },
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
