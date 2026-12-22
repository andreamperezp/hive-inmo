import styles from "./NavBadge.module.scss";
import { badgeText } from "@/hooks/useNavCounts";

/** Globito ámbar con número; no se muestra si el número es 0 */
const NavBadge = ({ count, label }) => {
  const text = badgeText(count);
  if (!text) return null;
  return (
    <span className={styles.badge} aria-label={`${count} ${label}`}>
      {text}
    </span>
  );
};

export default NavBadge;
