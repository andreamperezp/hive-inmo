import styles from "./VerifiedBadge.module.scss";

/**
 * Insignia de cuenta verificada (aprobada por el equipo de hive).
 * Abeja en ámbar y carbón: excepción de marca pedida por el CEO, ver CLAUDE.md.
 */
export const isUserVerified = (u) => {
  if (!u) return false;
  if (typeof u.isVerified === "boolean") return u.isVerified;
  if (u.approvalStatus) return u.approvalStatus === "approved";
  return false;
};

export default function VerifiedBadge({ size = 16, className = "", title = "Cuenta verificada" }) {
  return (
    <span
      className={`${styles.badge} ${className}`}
      title={title}
      aria-label={title}
      role="img"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <ellipse cx="8" cy="8" rx="4.2" ry="3" fill="#FAF7F2" stroke="#22262A" strokeWidth="1.2" transform="rotate(-25 8 8)" />
        <ellipse cx="16" cy="8" rx="4.2" ry="3" fill="#FAF7F2" stroke="#22262A" strokeWidth="1.2" transform="rotate(25 16 8)" />
        <ellipse cx="12" cy="14" rx="5" ry="6.5" fill="#F5A623" stroke="#22262A" strokeWidth="1.2" />
        <path d="M7.4 12.5h9.2M7.2 15.5h9.6" stroke="#22262A" strokeWidth="1.8" />
        <circle cx="12" cy="7.6" r="2.2" fill="#22262A" />
      </svg>
    </span>
  );
}
