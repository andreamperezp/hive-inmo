import { AnimatedDiv } from "@/components/ui";
import { ConsultButton } from "@/components/consultoria";
import styles from "./CallToAction.module.scss";
import Image from "next/image";
import LogoRounded from "@/assets/logo.svg?url";

export default function CallToAction() {
  const toTitleCase = (text = "") =>
    text
      .split(" ")
      .map((word) => (word ? word[0].toUpperCase() + word.slice(1) : ""))
      .join(" ");

  const empresasItems = [
    {
      title: "Facturación electrónica",
      desc: "Emisión y recepción de facturas electrónicas de forma segura y eficiente.",
    },
    {
      title: "Contabilidad",
      desc: "Gestión de la contabilidad financiera y administrativa de la inmobiliaria.",
    },
    {
      title: "Recursos humanos",
      desc: "Administración de nóminas, gestión de empleados y control de asistencia.",
    },
    {
      title: "Impuestos",
      desc: "Cálculo y presentación de impuestos de forma precisa y oportuna.",
    },
    { title: "Legal", desc: "Asesoría legal y gestión de trámites legales." },
  ];

  const parquesItems = [
    {
      title: "Administración de alquileres",
      desc: "Contratos, cobranzas y seguimiento de cada propiedad.",
    },
    {
      title: "Tasaciones",
      desc: "Valuación de propiedades con criterios de mercado.",
    },
    {
      title: "Desarrollos",
      desc: "Acompañamiento en proyectos desde el terreno hasta la venta.",
    },
    {
      title: "Marketing inmobiliario",
      desc: "Difusión de propiedades y de la marca de la inmobiliaria.",
    },
    {
      title: "Búsqueda de oportunidades",
      desc: "Identificación de terrenos con potencial para el desarrollo inmobiliario.",
    },
  ];

  return (
    <section className={styles.callToAction}>
      <AnimatedDiv animation="fadeInUp" delay={0}>
        <h2 className={styles.title}>
          Servicios para la gestión administrativa
        </h2>
      </AnimatedDiv>

      <div className={styles.cardsWrap}>
        <span aria-hidden className={styles.betweenGradient} />

        <div className={styles.leftColumn}>
          <AnimatedDiv animation="fadeInUp" delay={200}>
            <article className={styles.card}>
              <div className={`${styles.tag} ${styles.tagLeft}`}>Gestión de la inmobiliaria</div>
              <ul className={styles.list}>
                {empresasItems.map((item, index) => (
                  <li
                    key={item.title}
                    className={styles.item}
                    style={{
                      borderBottom:
                        index === empresasItems.length - 1
                          ? "none"
                          : "1px solid #FBE2B3",
                    }}
                  >
                    <strong className={styles.itemTitle}>
                      {toTitleCase(item.title)}
                      {item.desc ? ":" : ""}
                    </strong>
                    {item.desc ? (
                      <span className={styles.itemDesc}>
                        {" "}
                        {toTitleCase(item.desc)}
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            </article>
          </AnimatedDiv>
          <AnimatedDiv animation="fadeInUp" delay={300}>
            <div className={styles.empresasImage} aria-hidden>
              <Image
                src={LogoRounded}
                alt=""
                width={530}
                height={343}
              />
            </div>
          </AnimatedDiv>
        </div>

        <div className={styles.rightColumn}>
          <AnimatedDiv animation="fadeInUp" delay={300}>
            <article className={styles.card}>
              <div className={`${styles.tag} ${styles.tagRight}`}>
                Negocio inmobiliario
              </div>
              <ul className={styles.list}>
                {parquesItems.map((item, index) => (
                  <li
                    key={item.title}
                    className={styles.item}
                    style={{
                      borderBottom:
                        index === parquesItems.length - 1
                          ? "none"
                          : "1px solid #FBE2B3",
                    }}
                  >
                    <strong className={styles.itemTitle}>
                      {toTitleCase(item.title)}
                      {item.desc ? ":" : ""}
                    </strong>
                    {item.desc ? (
                      <span className={styles.itemDesc}>
                        {" "}
                        {toTitleCase(item.desc)}
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            </article>
          </AnimatedDiv>
        </div>
      </div>

      <AnimatedDiv animation="fadeInUp" delay={400}>
        <div className={styles.ctaWrap}>
          <ConsultButton
            animate={true}
            animationDelay={1200}
            style={{ width: "100%", maxWidth: "340px" }}
          >
            Consultanos
          </ConsultButton>
        </div>
      </AnimatedDiv>
    </section>
  );
}
