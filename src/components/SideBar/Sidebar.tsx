import { useMemo } from "react";
import { useLocation } from "react-router-dom";

import { IoSettingsOutline } from "react-icons/io5";
import { MdPointOfSale, MdInventory2, MdAssessment, MdHistory, MdMoneyOffCsred } from "react-icons/md";

import Box from "./Box";
import Library from "./Library";
import SidebarItem from "./SidebarItem";

import { labels } from "../../../common/constants";

/** ترتيب ثابت: نقطة البيع → الجلسات → المنتجات → الديون → التقارير → الإعدادات — الشريط على يسار الشاشة (بعد المحتوى في DOM مع RTL) */
function Sidebar() {
  const location = useLocation();
  const routes = useMemo(
    () => [
      {
        icon: MdPointOfSale,
        label: labels.pos,
        active: location.pathname === "/pos",
        href: "/pos",
      },
      {
        icon: MdHistory,
        label: labels.sessions,
        active: location.pathname === "/sessions",
        href: "/sessions",
      },
      {
        icon: MdInventory2,
        label: labels.products,
        active: location.pathname === "/products",
        href: "/products",
      },
      {
        icon: MdMoneyOffCsred,
        label: labels.debts,
        active: location.pathname === "/debts",
        href: "/debts",
      },
      {
        icon: MdAssessment,
        label: labels.reports,
        active: location.pathname === "/reports",
        href: "/reports",
      },
      {
        icon: IoSettingsOutline,
        label: labels.admin,
        active: location.pathname === "/admin",
        href: "/admin",
      },
    ],
    [location.pathname]
  );
  return (
    <div className="flex h-screen w-[20%] min-w-[200px] max-w-[280px] shrink-0 flex-col border-s border-neutral-900">
      <div
        className="
    md:flex flex-col
    hidden
    h-full w-full
    flex-1 min-h-0
    bg-black
    p-2 gap-y-2
    "
      >
        <Box className="shrink-0">
          <div
            className="
            flex flex-col
            px-4 py-3
            gap-y-3
            "
          >
            {routes.map((item) => (
              <SidebarItem key={item.href} {...item} />
            ))}
          </div>
        </Box>
        <Box className="min-h-0 flex-1 overflow-y-auto">
          <Library />
        </Box>
      </div>
    </div>
  );
}

export default Sidebar;
