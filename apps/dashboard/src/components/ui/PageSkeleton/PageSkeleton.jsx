import { Skeleton, Spinner } from "@/components/ui";
import NavbarDesktop from "@/components/layout/NavbarDesktop/NavbarDesktop";
import NavbarMobile from "@/components/layout/NavbarMobile/NavbarMobile";
import FooterMobile from "@/components/layout/FooterMobile/FooterMobile";
import styles from "./PageSkeleton.module.scss";

export default function PageSkeleton({
  variant = "default", // 'default', 'publicaciones', 'usuarios', 'messages'
  className = "",
  withNavbars = false,
}) {
  const renderSkeleton = () => {
    switch (variant) {
      case "publicaciones":
        return (
          <div className={styles.publicacionesContainer}>
            {/* Header skeleton */}
            <div className={styles.headerRow}>
              <Skeleton width="150px" height="28px" />
              <div className={styles.filtersRow}>
                <Skeleton width="120px" height="40px" />
                <Skeleton width="120px" height="40px" />
                <Skeleton width="180px" height="40px" />
                <Skeleton width="250px" height="40px" />
                <Skeleton width="120px" height="40px" />
              </div>
            </div>

            {/* Responsive DataTable skeleton */}
            <div className={styles.responsiveTable}>
              <div className={styles.tableHeader}>
                <Skeleton width="60px" height="24px" />
                <Skeleton width="80px" height="24px" />
                <Skeleton width="140px" height="24px" />
                <Skeleton width="180px" height="24px" />
                <Skeleton width="120px" height="24px" />
                <Skeleton width="100px" height="24px" />
                <Skeleton width="120px" height="24px" />
                <Skeleton width="80px" height="24px" />
                <Skeleton width="90px" height="24px" />
              </div>
              <div className={styles.tableBody}>
                {Array.from({ length: 10 }).map((_, rowIndex) => (
                  <div key={rowIndex} className={styles.tableRow}>
                    <Skeleton width="60px" height="20px" />
                    <Skeleton width="80px" height="24px" />
                    <Skeleton width="140px" height="16px" />
                    <Skeleton width="180px" height="16px" />
                    <Skeleton width="120px" height="16px" />
                    <Skeleton width="100px" height="16px" />
                    <Skeleton width="120px" height="16px" />
                    <Skeleton width="80px" height="16px" />
                    <Skeleton width="90px" height="28px" />
                  </div>
                ))}
              </div>
            </div>

            {/* Mobile cards grid skeleton */}
            <div className={styles.mobileCards}>
              <div className={styles.mobileSearch}>
                <Skeleton width="100%" height="44px" />
              </div>
              <div className={styles.cardsGrid}>
                {Array.from({ length: 5 }).map((_, index) => (
                  <div key={index} className={styles.card}>
                    <div className={styles.cardHeader}>
                      <Skeleton width="100%" height="60px" />
                    </div>
                    <div className={styles.cardContent}>
                      <div className={styles.cardInfo}>
                        <Skeleton width="120px" height="18px" />
                        <Skeleton width="80px" height="14px" />
                        <Skeleton width="100px" height="14px" />
                      </div>
                      <div className={styles.cardMeta}>
                        <Skeleton width="60px" height="14px" />
                        <Skeleton width="80px" height="16px" />
                      </div>
                    </div>
                    <div className={styles.cardActions}>
                      <Skeleton width="90px" height="32px" />
                    </div>
                  </div>
                ))}
              </div>
              <div className={styles.loadMore}>
                <Skeleton width="140px" height="40px" />
              </div>
            </div>

            {/* Pagination skeleton */}
            <div className={styles.paginationContainer}>
              <Skeleton width="300px" height="40px" />
            </div>
          </div>
        );

      case "usuarios":
        return (
          <div className={styles.usuariosContainer}>
            {/* Header skeleton */}
            <div className={styles.headerRow}>
              <Skeleton width="120px" height="28px" />
              <div className={styles.filtersRow}>
                <Skeleton width="120px" height="40px" />
                <Skeleton width="180px" height="40px" />
                <Skeleton width="250px" height="40px" />
                <Skeleton width="120px" height="40px" />
              </div>
            </div>

            {/* Responsive DataTable skeleton */}
            <div className={styles.responsiveTable}>
              <div className={styles.tableHeader}>
                <Skeleton width="60px" height="24px" />
                <Skeleton width="140px" height="24px" />
                <Skeleton width="100px" height="24px" />
                <Skeleton width="80px" height="24px" />
                <Skeleton width="180px" height="24px" />
                <Skeleton width="120px" height="24px" />
                <Skeleton width="100px" height="24px" />
                <Skeleton width="120px" height="24px" />
                <Skeleton width="60px" height="24px" />
                <Skeleton width="60px" height="24px" />
                <Skeleton width="80px" height="24px" />
              </div>
              <div className={styles.tableBody}>
                {Array.from({ length: 10 }).map((_, rowIndex) => (
                  <div key={rowIndex} className={styles.tableRow}>
                    <Skeleton width="60px" height="20px" />
                    <Skeleton width="140px" height="16px" />
                    <Skeleton width="100px" height="16px" />
                    <Skeleton width="80px" height="16px" />
                    <Skeleton width="180px" height="16px" />
                    <Skeleton width="120px" height="16px" />
                    <Skeleton width="100px" height="16px" />
                    <Skeleton width="120px" height="16px" />
                    <Skeleton width="60px" height="16px" />
                    <Skeleton width="60px" height="16px" />
                    <div className={styles.actionsCell}>
                      <Skeleton width="24px" height="24px" variant="circular" />
                      <Skeleton width="24px" height="24px" variant="circular" />
                      <Skeleton width="24px" height="24px" variant="circular" />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Mobile cards grid skeleton */}
            <div className={styles.mobileCards}>
              <div className={styles.mobileSearch}>
                <Skeleton width="100%" height="44px" />
              </div>
              <div className={styles.cardsGrid}>
                {Array.from({ length: 5 }).map((_, index) => (
                  <div key={index} className={styles.userCard}>
                    <div className={styles.userCardHeader}>
                      <Skeleton variant="circular" width="48px" height="48px" />
                      <div className={styles.userCardInfo}>
                        <Skeleton width="120px" height="18px" />
                        <Skeleton width="80px" height="14px" />
                        <Skeleton width="100px" height="14px" />
                      </div>
                    </div>
                    <div className={styles.userCardContent}>
                      <div className={styles.userCardMeta}>
                        <Skeleton width="60px" height="14px" />
                        <Skeleton width="60px" height="14px" />
                      </div>
                      <div className={styles.userCardActions}>
                        <Skeleton
                          width="24px"
                          height="24px"
                          variant="circular"
                        />
                        <Skeleton
                          width="24px"
                          height="24px"
                          variant="circular"
                        />
                        <Skeleton
                          width="24px"
                          height="24px"
                          variant="circular"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <div className={styles.loadMore}>
                <Skeleton width="140px" height="40px" />
              </div>
            </div>

            {/* Pagination skeleton */}
            <div className={styles.paginationContainer}>
              <Skeleton width="300px" height="40px" />
            </div>
          </div>
        );

      case "messages":
        return (
          <div className={styles.hiveChatsMessages}>
            <div className={styles.hiveChatRoomsMessagesSection}>
              <div className={styles.hiveChatTitleHeader}>
                <Skeleton width="150px" height="24px" />
                <Skeleton variant="circular" width="25px" height="25px" />
              </div>

              <div className={styles.hiveChatRoomsMessagesFilesHolder}>
                {/* Chat Rooms */}
                <div className={styles.hiveChatRooms}>
                  <div className={styles.roleGroupsTabButtons}>
                    <Skeleton width="80px" height="32px" />
                    <div className={styles.tabButtonsVerticalDivider}></div>
                    <Skeleton width="80px" height="32px" />
                  </div>

                  <div className={styles.hiveChatRoomsList}>
                    {Array.from({ length: 5 }).map((_, index) => (
                      <div key={index} className={styles.chatRoomButton}>
                        <div className={styles.roomAvatarUsername}>
                          <Skeleton
                            variant="circular"
                            width="40px"
                            height="40px"
                          />
                          <div className={styles.usernameLastMessage}>
                            <Skeleton width="120px" height="16px" />
                            <Skeleton width="100px" height="14px" />
                          </div>
                        </div>
                        <div className={styles.roomLastTimeUnreadMessage}>
                          <Skeleton width="40px" height="12px" />
                          <Skeleton
                            variant="circular"
                            width="14px"
                            height="14px"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Messages Area */}
                <div className={styles.hiveChatRoomMessages}>
                  <div className={styles.roomMessagesBubble}>
                    <div className={styles.messagesBubbleHeader}>
                      <div className={styles.bubbleHeaderUser}>
                        <Skeleton
                          variant="circular"
                          width="40px"
                          height="40px"
                        />
                        <div className={styles.headerUserProfile}>
                          <Skeleton width="120px" height="16px" />
                        </div>
                      </div>
                    </div>

                    <div className={styles.messagesBubbleBody}>
                      {Array.from({ length: 6 }).map((_, index) => (
                        <div key={index} className={styles.messageBubble}>
                          <Skeleton width="200px" height="40px" />
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className={styles.roomMessageSendForm}>
                    <div className={styles.messageSendInputSubmit}>
                      <div className={styles.inputAttachFile}>
                        <Skeleton width="100%" height="48px" />
                      </div>
                      <Skeleton width="177px" height="48px" />
                    </div>
                  </div>
                </div>

                {/* Files Section */}
                <div className={styles.hiveChatRoomFiles}>
                  <div className={styles.chatFilesHeader}>
                    <Skeleton width="100px" height="22px" />
                  </div>

                  <div className={styles.chatFilesList}>
                    {Array.from({ length: 3 }).map((_, index) => (
                      <div key={index} className={styles.chatFile}>
                        <div className={styles.fileInfo}>
                          <Skeleton width="24px" height="24px" />
                          <div className={styles.fileNameWeight}>
                            <Skeleton width="100px" height="16px" />
                            <Skeleton width="60px" height="12px" />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        );

      default:
        return (
          <div className={styles.defaultContainer}>
            <Spinner size="large" text="Cargando" />
          </div>
        );
    }
  };

  if (withNavbars) {
    return (
      <>
        <NavbarDesktop />
        <NavbarMobile />
        <main className={styles.main}>
          <div className={`${styles.container} ${className}`}>
            {renderSkeleton()}
          </div>
        </main>
        <FooterMobile />
      </>
    );
  }

  return (
    <div className={`${styles.container} ${className}`}>{renderSkeleton()}</div>
  );
}
