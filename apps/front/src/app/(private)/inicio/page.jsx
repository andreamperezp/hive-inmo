import { Feed, UserProfile, FooterFeed } from "@/components";
import SidebarAd from "@/components/ads/SidebarAd/SidebarAd";
import styles from "@/styles/pages/Feed.module.scss";
import { getMyProfile } from "@/actions/profile/profile";
import { getActiveAds } from "@/actions/ads/hiveAds";

export default async function DashboardPage() {
  const [user, ads] = await Promise.all([getMyProfile(), getActiveAds()]);
  const sidebarAd = ads.sidebar[0];

  return (
    <div className={styles.container + " container-padding"}>
      <div className={styles.leftSidebar}>
        <UserProfile showContacts />
      </div>
      <div className={styles.mainContent}>
        <Feed user={user} feedAds={ads.feed} feedEvery={ads.feedEvery} />
      </div>
      <div className={styles.rightSidebar}>
        {sidebarAd && <SidebarAd ad={sidebarAd} />}
        <div className={styles.footer}>
          <FooterFeed />
        </div>
      </div>
    </div>
  );
}
