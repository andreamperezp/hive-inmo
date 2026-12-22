"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components";
import StatusCard from "../StatusCard/StatusCard";

/**
 * @param {{ error?: Error & { digest?: string }; reset?: () => void }} props
 */
export default function ErrorView({ reset }) {
  const router = useRouter();

  const handleReset = () => {
    if (reset) {
      router.refresh();
      reset();
    } else {
      window.location.reload();
    }
  };

  return (
    <StatusCard
      title="Algo salió mal"
      description="Puede ser algo momentáneo. Probá de nuevo en unos segundos; si sigue pasando, avisanos."
    >
      <Button variant="accent" onClick={handleReset}>
        Reintentar
      </Button>
      <Button variant="outline" onClick={() => router.push("/inicio")}>
        Ir al inicio
      </Button>
    </StatusCard>
  );
}
