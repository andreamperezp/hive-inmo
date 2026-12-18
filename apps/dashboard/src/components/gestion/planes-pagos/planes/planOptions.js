export const PLAN_OPTIONS = [
  {
    key: "gratuito",
    title: "Gratuito",
    price: "$0",
    apiValue: "free",
    features: [
      { name: "Descuentos y beneficios", included: false },
      { name: "Mensajería ilimitada", included: false },
      { name: "Comunidades ilimitadas", included: false },
      { name: "Directorio de contactos", included: false },
      { name: "Eventos exclusivos", included: false },
      { name: "Consultoría personalizada", included: false },
    ],
  },
  {
    key: "partner",
    title: "Partner",
    price: "$10.000",
    beforePrice: "$14.999",
    apiValue: "full",
    features: [
      { name: "Descuentos y beneficios", included: true },
      { name: "Mensajería ilimitada", included: true },
      { name: "Comunidades ilimitadas", included: true },
      { name: "Directorio de contactos", included: true },
      { name: "Eventos exclusivos", included: true },
      { name: "Consultoría personalizada", included: true },
    ],
  },
  {
    key: "socio",
    title: "Socio",
    price: "$6000",
    beforePrice: "$9.999",
    apiValue: "basic",
    features: [
      { name: "Descuentos y beneficios", included: true },
      { name: "Mensajería ilimitada", included: true },
      { name: "Directorio de contactos", included: true },
      { name: "Comunidades ilimitadas", included: false },
      { name: "Eventos exclusivos", included: false },
      { name: "Consultoría personalizada", included: false },
    ],
  },
];

