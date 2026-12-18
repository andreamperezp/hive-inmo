"use client";
import React from "react";
import styles from "./PlansGrid.module.scss";
import PlanCard from "../PlanCard/PlanCard";
import PremiumPlanCard from "../PremiumPlanCard/PremiumPlanCard";
import { PLAN_OPTIONS } from "../planOptions";

/**
 * @param {{
 *   onSubscribe?: (planTitle: string) => void;
 *   onPlanClick?: (planId: number | string) => void;
 *   plans?: Array<{
 *     id?: number | string;
 *     key: string;
 *     title: string;
 *     price: string;
 *     beforePrice?: string | null;
 *     features: Array<{ name: string; included: boolean }>;
 *   }>;
 *   hideActions?: boolean;
 *   selectedPlanId?: number | string;
 * }} props
 */
export default function PlansGrid({
  onSubscribe,
  plans,
  hideActions = false,
  onPlanClick,
  selectedPlanId,
}) {
  const handleSubscribe = (planTitle) => {
    if (onSubscribe) {
      onSubscribe(planTitle);
    }
  };

  const handlePlanClick = (planId) => {
    if (onPlanClick && planId) {
      onPlanClick(planId);
    }
  };

  const plansToRender = plans || PLAN_OPTIONS;

  return (
    <div className={styles.grid}>
      {plansToRender.map((plan) => {
        const isSelected =
          selectedPlanId &&
          plan.id &&
          String(plan.id) === String(selectedPlanId);
        const isFullPlan =
          plan?.apiValue === "full" || plan?.key?.toLowerCase() === "partner";
        const showPopularBadge = isFullPlan;
        const handleClick = () => {
          if (plan.id) {
            handlePlanClick(plan.id);
          } else {
            handleSubscribe(plan.title);
          }
        };

        const wrapperClass = `${styles.planCardWrapper} ${
          isSelected ? styles.selected : ""
        }`;

        // Para el plan full (partner) usamos siempre PremiumPlanCard para mostrar el badge "Más Popular"
        if (isSelected) {
          return (
            <div key={plan.title} className={wrapperClass}>
              <PremiumPlanCard
                title={plan.title}
                beforePrice={plan.beforePrice}
                price={plan.price}
                features={plan.features}
                onSubscribe={handleClick}
                hideAction={hideActions}
                selected={isSelected}
                showPopularBadge={showPopularBadge}
                key={plan.key}
              />
            </div>
          );
        }

        return (
          <div key={plan.title} className={wrapperClass}>
            <PlanCard
              title={plan.title}
              price={plan.price}
              features={plan.features}
              beforePrice={plan.beforePrice || null}
              onSubscribe={handleClick}
              hideAction={hideActions}
              selected={isSelected}
              showPopularBadge={showPopularBadge}
            />
          </div>
        );
      })}
    </div>
  );
}
