import { redirect } from "next/navigation";
import { PAYMENTS_ENABLED } from "@/constants/features";

// Sección apagada en hive: se redirige al inicio. El código sigue en el repo.
export default function Layout({ children }) {
  if (!PAYMENTS_ENABLED) redirect("/inicio");
  return children;
}
