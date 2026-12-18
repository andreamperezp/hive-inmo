import { Outlet } from "react-router";
import PanelLayout from "@/app/pages/panel/layout";

const WithPanelLayout = () => {
  return (
    <PanelLayout>
      <Outlet />
    </PanelLayout>
  );
};

export default WithPanelLayout;
