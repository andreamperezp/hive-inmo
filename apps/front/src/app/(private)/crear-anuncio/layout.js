import { redirect } from "next/navigation";
import { USER_ADS_ENABLED } from "@/constants/features";

// Sección apagada en hive: se redirige al inicio. El código sigue en el repo.
export default function Layout({ children }) {
  if (!USER_ADS_ENABLED) redirect("/inicio");
  return children;
}
