import styles from "./VerifiedBadge.module.scss";

/**
 * Insignia de cuenta verificada (aprobada por el equipo de hive).
 * Sello ámbar con tilde carbón; al pasar el mouse muestra "Cuenta verificada".
 */
export const isUserVerified = (u) => {
  if (!u) return false;
  if (typeof u.isVerified === "boolean") return u.isVerified;
  if (u.approvalStatus) return u.approvalStatus === "approved";
  return false;
};

const SEAL_PATH =
  "M12.00 0.45 L12.75 0.63 L13.43 1.12 L14.03 1.80 L14.54 2.51 L15.02 3.10 L15.54 3.45 L16.16 3.57 L16.91 3.49 L17.78 3.35 L18.68 3.29 L19.51 3.43 L20.17 3.83 L20.57 4.49 L20.71 5.32 L20.65 6.22 L20.51 7.09 L20.43 7.84 L20.55 8.46 L20.90 8.98 L21.49 9.46 L22.20 9.97 L22.88 10.57 L23.37 11.25 L23.55 12.00 L23.37 12.75 L22.88 13.43 L22.20 14.03 L21.49 14.54 L20.90 15.02 L20.55 15.54 L20.43 16.16 L20.51 16.91 L20.65 17.78 L20.71 18.68 L20.57 19.51 L20.17 20.17 L19.51 20.57 L18.68 20.71 L17.78 20.65 L16.91 20.51 L16.16 20.43 L15.54 20.55 L15.02 20.90 L14.54 21.49 L14.03 22.20 L13.43 22.88 L12.75 23.37 L12.00 23.55 L11.25 23.37 L10.57 22.88 L9.97 22.20 L9.46 21.49 L8.98 20.90 L8.46 20.55 L7.84 20.43 L7.09 20.51 L6.22 20.65 L5.32 20.71 L4.49 20.57 L3.83 20.17 L3.43 19.51 L3.29 18.68 L3.35 17.78 L3.49 16.91 L3.57 16.16 L3.45 15.54 L3.10 15.02 L2.51 14.54 L1.80 14.03 L1.12 13.43 L0.63 12.75 L0.45 12.00 L0.63 11.25 L1.12 10.57 L1.80 9.97 L2.51 9.46 L3.10 8.98 L3.45 8.46 L3.57 7.84 L3.49 7.09 L3.35 6.22 L3.29 5.32 L3.43 4.49 L3.83 3.83 L4.49 3.43 L5.32 3.29 L6.22 3.35 L7.09 3.49 L7.84 3.57 L8.46 3.45 L8.98 3.10 L9.46 2.51 L9.97 1.80 L10.57 1.12 L11.25 0.63Z";

export const VerifiedSeal = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d={SEAL_PATH} fill="#F5A623" />
    <path
      d="M7.6 12.3l3 3 5.8-6.2"
      fill="none"
      stroke="#22262A"
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export default function VerifiedBadge({ size = 16, className = "", title = "Cuenta verificada", tooltip = true }) {
  return (
    <span
      className={`${styles.badge} ${className}`}
      aria-label={title}
      role="img"
      tabIndex={tooltip ? 0 : undefined}
      style={{ width: size, height: size }}
    >
      <VerifiedSeal size={size} />
      {tooltip && (
        <span className={styles.tooltip} aria-hidden="true">
          <VerifiedSeal size={14} />
          {title}
        </span>
      )}
    </span>
  );
}
