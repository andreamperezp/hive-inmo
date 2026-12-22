"use client";
import { Button } from "@/components/ui";
import { useNavigate } from "react-router-dom";
import ArrowLeftIcon from "@/assets/arrow-left.svg?react";
import styles from "./VolverButton.module.scss";

/**
 * @param {{ className?: string; variant?: string }} props
 */
const VolverButton = ({ className, variant = "light-blue" }) => {
  const navigate = useNavigate();

  const handleVolver = () => {
    navigate(-1);
  };

  return (
    <div className={`${styles.container} ${className || ""}`}>
      <Button
        variant={variant}
        onClick={handleVolver}
        icon={<ArrowLeftIcon width={16} height={13} color="#22262A" />}
      >
        Volver
      </Button>
    </div>
  );
};

export default VolverButton;
