"use client";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui";
import styles from "./ButtonAds.module.scss";
import { USER_ADS_ENABLED } from "@/constants/features";

const ButtonAds = ({ style, hideOnDesktop = false, rounded = "none" }) => {
  const router = useRouter();

  // En hive los usuarios no compran anuncios: los carga el equipo desde el panel.
  if (!USER_ADS_ENABLED) return null;

  const handleClick = () => {
    router.push("/crear-anuncio");
  };

  return (
    <div className={hideOnDesktop ? styles.hideOnDesktop : ""}>
      <Button onClick={handleClick} style={style} rounded={rounded}>
        Crear Anuncio
      </Button>
    </div>
  );
};

export default ButtonAds;
