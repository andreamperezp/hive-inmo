import { Feed, UserProfile, FooterFeed } from "@/components";
import SidebarAd from "@/components/ads/SidebarAd/SidebarAd";
import styles from "@/styles/pages/Feed.module.scss";
import { getMyProfile } from "@/actions/profile/profile";
import { getActiveAds } from "@/actions/ads/hiveAds";

export default async function DashboardPage() {
  const [user, ads] = await Promise.all([getMyProfile(), getActiveAds()]);

  return (
    <div className={styles.container + " container-padding"}>
      <div className={styles.leftSidebar}>
        <UserProfile showContacts />
        {ads.left && <SidebarAd ad={ads.left} shape="tall" />}
      </div>
      <div className={styles.mainContent}>
        <Feed user={user} feedAds={ads.feed} feedEvery={ads.feedEvery} />
      </div>
      <div className={styles.rightSidebar}>
        {ads.rightTop && <SidebarAd ad={ads.rightTop} />}
        {ads.rightBottom && <SidebarAd ad={ads.rightBottom} />}
        <div className={styles.footer}>
          <FooterFeed />
        </div>
      </div>
    </div>
  );
}
