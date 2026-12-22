"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components";
import StatusCard from "../StatusCard/StatusCard";

export default function NotFoundView() {
  const router = useRouter();
  return (
    <StatusCard
      title="No encontramos esta página"
      description="Puede que el enlace esté mal escrito o que la página ya no exista."
    >
      <Button variant="accent" onClick={() => router.push("/inicio")}>
        Ir al inicio
      </Button>
    </StatusCard>
  );
}
