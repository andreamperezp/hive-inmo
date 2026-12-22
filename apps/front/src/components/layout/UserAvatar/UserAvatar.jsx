import styles from "./UserAvatar.module.scss";

export const displayName = (user) =>
  user?.roleKey === "persona"
    ? `${user?.firstName ?? ""} ${user?.lastName ?? ""}`.trim() || "Usuario"
    : user?.firstName || user?.name || "Usuario";

const initials = (user) =>
  displayName(user)
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || "")
    .join("") || "?";

/** Foto del usuario o, si no tiene, sus iniciales */
const UserAvatar = ({ user, size = 24, showVerified = false }) => (
  <span
    className={styles.avatar}
    style={{ width: size, height: size, fontSize: Math.round(size * 0.38) }}
    aria-hidden="true"
  >
    {user?.avatarUrl ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={user.avatarUrl} alt="" className={styles.img} />
    ) : (
      initials(user)
    )}
    {showVerified && (user?.isVerified || user?.verified) && (
      <span className={styles.verified} />
    )}
  </span>
);

export default UserAvatar;
