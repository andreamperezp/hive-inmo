"use client";
import { useProfile } from "@/contexts/ProfileContext";

/**
 * Etapa 2: estado de revisión de la cuenta logueada.
 * Una cuenta en revisión puede mirar pero no interactuar.
 */
export default function useAccountStatus() {
  const { profile } = useProfile();
  const status = profile?.approvalStatus || "approved";
  return {
    status,
    isPending: status === "pending",
    isApproved: status === "approved",
  };
}
