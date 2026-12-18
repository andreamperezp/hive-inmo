import styles from './UserProfile.module.scss'
import { useAuth } from '@/contexts/AuthContext'
import { Link } from 'react-router-dom'

const UserProfile = ({ showInMobile = false }) => {
  const { user } = useAuth()
  return (
    <div className={`${styles.userCard} ${showInMobile ? styles.showInMobile : ''}`}>
      <div className={styles.userHeader}>
        {user?.bannerUrl ? (
          <img
            src={user.bannerUrl}
            alt="Cover"
            className={styles.coverImage}
          />
        ) : (
          <div className={styles.plainBanner}></div>
        )}
        <div className={styles.profileContainer}>
          <Link to={`/perfil/${user?.id}`} className={styles.profileLink}>
            <img
              src={user?.avatarUrl || '/images/profile.svg'}
              alt="Profile"
              className={styles.profileImage}
            />
          </Link>
        </div>
      </div>

      <div className={styles.userInfo}>
        <h3 className={`${styles.userName} u-wrap-anywhere`}>
          <Link to={`/perfil/${user?.id}`} className={styles.nameLink}>
            {[user?.firstName, user?.lastName].filter(Boolean).join(' ') || 'Usuario'}
          </Link>
        </h3>
        <p className={styles.userSubtitle}>
          {user?.profile?.industry || user?.company || ''}
        </p>

      </div>
    </div>
  )
}

export default UserProfile