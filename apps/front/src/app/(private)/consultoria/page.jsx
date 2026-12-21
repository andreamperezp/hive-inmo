import { redirect } from "next/navigation";
import { CONSULTORIA_ENABLED } from "@/constants/features";
import { Hero, Question, CallToAction, Footer, ConsultModalRoot } from "@/components/consultoria";

export default function ConsultoriaPage() {
  // Sección oculta por ahora (ver constants/features.js)
  if (!CONSULTORIA_ENABLED) redirect("/inicio");

  return (
    <>
      <Hero />
      <Question />
      <CallToAction />
      <Footer />
      <ConsultModalRoot />
    </>
  );
}
