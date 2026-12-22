import { redirect } from "next/navigation";

// Etapa 2: ya no se crean cuentas de parque industrial
export default function IndustrialFormPage() {
  redirect("/crear-cuenta/empresa");
}
