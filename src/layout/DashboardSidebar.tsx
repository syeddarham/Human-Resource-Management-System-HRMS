"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSidebar } from "@/context/SidebarContext";
import { useBranding } from "@/context/BrandingContext";
import { useTheme } from "@/context/ThemeContext";
import {
  ChevronDownIcon,
  HorizontaLDots,
  GridIcon,
  GroupIcon,
  CalenderIcon,
  DollarLineIcon,
  ListIcon,
  ShootingStarIcon,
  CheckLineIcon,
  BoltIcon,
  PaperPlaneIcon,
  CloseLineIcon,
  AlertIcon,
  ChatIcon,
  BellIcon,
} from "@/icons";

type NavItem = {
  name: string;
  icon: React.ReactNode;
  path?: string;
  subItems?: { name: string; path: string }[];
};

const navItems: NavItem[] = [
  { icon: <GridIcon />, name: "Dashboard", path: "/dashboard" },
  { icon: <GroupIcon />, name: "Employees", path: "/dashboard/employees" },
  {
    icon: <DollarLineIcon />, name: "Payslip",
    subItems: [
      { name: "Set Salary", path: "/dashboard/payslip/set-salary" },
      { name: "Payroll", path: "/dashboard/payslip/payroll" },
    ],
  },
  {
    icon: <CalenderIcon />,
    name: "Attendance",
    path: "/dashboard/attendance",
  },
  {
    icon: <ListIcon />,
    name: "Leave",
    path: "/dashboard/leave",
  },
  { icon: <CalenderIcon />, name: "Holidays", path: "/dashboard/holidays" },
  { icon: <ShootingStarIcon />, name: "Awards", path: "/dashboard/awards" },
  { icon: <BoltIcon />, name: "Promotion", path: "/dashboard/promotions" },
  { icon: <PaperPlaneIcon />, name: "Resignation", path: "/dashboard/resignations" },
  { icon: <CloseLineIcon />, name: "Termination", path: "/dashboard/terminations" },
  { icon: <AlertIcon />, name: "Warnings", path: "/dashboard/warnings" },
  { icon: <ChatIcon />, name: "Complaint", path: "/dashboard/complaints" },
  { icon: <BellIcon />, name: "Events", path: "/dashboard/events" },
  { icon: <BoltIcon />, name: "Announcements", path: "/dashboard/announcements" },
];

const adminItems: NavItem[] = [
  {
    icon: <CheckLineIcon />, name: "Admin",
    subItems: [
      { name: "Company Structure", path: "/dashboard/admin/structure" },
      { name: "Branding Settings", path: "/dashboard/admin/branding" },
      { name: "Roles & Permissions", path: "/dashboard/admin/roles" },
      { name: "User Accounts", path: "/dashboard/admin/users" },
      { name: "Departments", path: "/dashboard/admin/departments" },
      { name: "Designations", path: "/dashboard/admin/designations" },
      { name: "Locations", path: "/dashboard/admin/locations" },
      { name: "Type Management", path: "/dashboard/admin/types" },
      { name: "Working Days", path: "/dashboard/admin/working-days" },
      { name: "Currency Settings", path: "/dashboard/admin/currency" },
      { name: "Company Settings", path: "/dashboard/admin/settings" },
    ],
  },
];

const essItems: NavItem[] = [
  { icon: <GridIcon />, name: "Dashboard", path: "/dashboard" },
  { icon: <GroupIcon />, name: "My Profile", path: "/dashboard/profile" },
  { icon: <ListIcon />, name: "My Leave", path: "/dashboard/leave" },
  { icon: <CalenderIcon />, name: "My Attendance", path: "/dashboard/attendance" },
  { icon: <DollarLineIcon />, name: "My Salary", path: "/dashboard/payslip/my" },
  { icon: <ShootingStarIcon />, name: "My Loans", path: "/dashboard/loans" },
  { icon: <BoltIcon />, name: "Announcements", path: "/dashboard/announcements" },
];

const DashboardSidebar: React.FC = () => {
  const { isExpanded, isMobileOpen } = useSidebar();
  const { settings: brand } = useBranding();
  const { theme } = useTheme();
  const pathname = usePathname();
  const isActive = useCallback((path: string) => path === pathname, [pathname]);
  const showLabels = isExpanded || isMobileOpen;

  const [userRole, setUserRole] = useState<number | null>(null);

  useEffect(() => {
    async function fetchUser() {
      try {
        const res = await fetch("/api/admin/me");
        if (res.ok) {
          const data = await res.json();
          setUserRole(data.roleId);
        }
      } catch (error) {
        console.error("Failed to fetch user role:", error);
      }
    }
    fetchUser();
  }, []);

  const isEmployee = userRole === 7;
  const isAdmin = userRole === 4 || userRole === 6;

  const getSidebarBg = () => {
    if (brand.sidebarStyle === "colored")
      return { background: brand.themeColor };
    if (brand.sidebarStyle === "gradient")
      return { background: `linear-gradient(180deg, ${brand.themeColor} 0%, ${brand.themeColor}99 100%)` };
    return {};
  };
  const isColoredSidebar = brand.sidebarStyle !== "plain";
  const logoUrl = (theme === "dark" || brand.themeMode === "dark")
    ? (brand.darkLogo || brand.lightLogo)
    : brand.lightLogo;

  const [openSubmenu, setOpenSubmenu] = useState<{ type: "main" | "admin"; index: number } | null>(null);
  const [subMenuHeight, setSubMenuHeight] = useState<Record<string, number>>({});
  const subMenuRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    let matched = false;
    ([
      { type: "main" as const, items: navItems },
      { type: "admin" as const, items: adminItems },
    ]).forEach(({ type, items }) => {
      items.forEach((nav, index) => {
        nav.subItems?.forEach((sub) => {
          if (isActive(sub.path)) { setOpenSubmenu({ type, index }); matched = true; }
        });
      });
    });
    if (!matched) setOpenSubmenu(null);
  }, [pathname, isActive]);

  useEffect(() => {
    if (openSubmenu) {
      const key = `${openSubmenu.type}-${openSubmenu.index}`;
      if (subMenuRefs.current[key]) {
        setSubMenuHeight((prev) => ({ ...prev, [key]: subMenuRefs.current[key]?.scrollHeight || 0 }));
      }
    }
  }, [openSubmenu]);

  const handleToggle = (index: number, type: "main" | "admin") => {
    setOpenSubmenu((prev) =>
      prev && prev.type === type && prev.index === index ? null : { type, index }
    );
  };

  const renderItems = (items: NavItem[], type: "main" | "admin") => (
    <ul className="flex flex-col gap-0.5">
      {items.map((nav, index) => {
        const isOpen = openSubmenu?.type === type && openSubmenu?.index === index;
        return (
          <li key={nav.name}>
            {nav.subItems ? (
              <>
                <button
                  onClick={() => handleToggle(index, type)}
                  title={!showLabels ? nav.name : undefined}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150
                    ${isOpen ? "bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400" : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-white/[0.05] hover:text-gray-900 dark:hover:text-white"}
                    ${!showLabels ? "justify-center" : "justify-start"}`}
                >
                  <span className="flex-shrink-0 w-5 h-5">{nav.icon}</span>
                  {showLabels && (
                    <>
                      <span className="flex-1 text-left truncate">{nav.name}</span>
                      <ChevronDownIcon className={`w-4 h-4 flex-shrink-0 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
                    </>
                  )}
                </button>
                {showLabels && (
                  <div
                    ref={(el) => { subMenuRefs.current[`${type}-${index}`] = el; }}
                    className="overflow-hidden transition-all duration-300 ease-in-out"
                    style={{ height: isOpen ? `${subMenuHeight[`${type}-${index}`] ?? 0}px` : "0px" }}
                  >
                    <ul className="mt-1 ml-8 space-y-0.5 pb-1">
                      {nav.subItems.map((sub) => (
                        <li key={sub.name}>
                          <Link
                            href={sub.path}
                            className={`block px-3 py-2 rounded-lg text-sm transition-all duration-150
                              ${isActive(sub.path)
                                ? "bg-brand-500 text-white font-medium"
                                : "text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-white/[0.05] hover:text-gray-800 dark:hover:text-white"
                              }`}
                          >
                            {sub.name}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </>
            ) : (
              nav.path && (
                <Link
                  href={nav.path}
                  title={!showLabels ? nav.name : undefined}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150
                    ${isActive(nav.path) ? "bg-brand-500 text-white" : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-white/[0.05] hover:text-gray-900 dark:hover:text-white"}
                    ${!showLabels ? "justify-center" : ""}`}
                >
                  <span className="flex-shrink-0 w-5 h-5">{nav.icon}</span>
                  {showLabels && <span className="truncate">{nav.name}</span>}
                </Link>
              )
            )}
          </li>
        );
      })}
    </ul>
  );

  return (
    <>
      {isMobileOpen && (
        <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" />
      )}

      <aside
        className={`
          fixed top-0 left-0 z-50 h-screen flex flex-col
          bg-white dark:bg-gray-900
          border-r border-gray-200 dark:border-gray-800
          transition-all duration-300 ease-in-out
          ${isExpanded ? "w-64" : "w-[72px]"}
          ${isMobileOpen ? "translate-x-0 w-64" : "-translate-x-full lg:translate-x-0"}
          ${brand.sidebarVariant === "floating" ? "m-2 h-[calc(100vh-16px)] rounded-2xl shadow-xl" : ""}
        `}
        style={getSidebarBg()}
      >
        {/* Logo */}
        <div className={`flex-shrink-0 flex items-center h-16 px-4 border-b ${
          isColoredSidebar ? "border-white/10" : "border-gray-100 dark:border-gray-800"
        } ${showLabels ? "gap-3" : "justify-center"}`}>
          {logoUrl ? (
            <img
              src={logoUrl}
              alt="Logo"
              className="h-8 max-w-[120px] object-contain flex-shrink-0"
            />
          ) : (
            <>
              <div className="flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: isColoredSidebar ? "rgba(255,255,255,0.2)" : brand.themeColor }}>
                <svg width="18" height="18" viewBox="0 0 32 32" fill="none">
                  <path d="M16 4C10.477 4 6 8.477 6 14C6 17.315 7.594 20.256 10 22.163V28H22V22.163C24.406 20.256 26 17.315 26 14C26 8.477 21.523 4 16 4Z" fill="white" fillOpacity="0.9"/>
                  <circle cx="16" cy="14" r="4" fill={isColoredSidebar ? "rgba(255,255,255,0.5)" : "#1D4ED8"}/>
                </svg>
              </div>
              {showLabels && (
                <div className="overflow-hidden">
                  <p className={`text-sm font-bold leading-none ${ isColoredSidebar ? "text-white" : "text-gray-900 dark:text-white" }`}>
                    {brand.company_name || brand.titleText || "HRMS"}
                  </p>
                  <p className={`text-xs leading-none mt-0.5 ${ isColoredSidebar ? "text-white/60" : "text-gray-400 dark:text-gray-500" }`}>Platform</p>
                </div>
              )}
            </>
          )}
        </div>

        {/* Scrollable Nav */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden py-4 px-3 space-y-6 no-scrollbar">
          {/* Main Modules */}
          <div>
            {showLabels && (
              <p className="px-3 mb-2 text-[10px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500">
                Modules
              </p>
            )}
            {!showLabels && (
              <div className="flex justify-center mb-2">
                <HorizontaLDots className="w-4 h-4 text-gray-300 dark:text-gray-600" />
              </div>
            )}
            {renderItems(isEmployee ? essItems : navItems, "main")}
          </div>

          {/* Admin */}
          {isAdmin && (
            <div>
              {!showLabels && (
                <div className="flex justify-center mb-2">
                  <HorizontaLDots className="w-4 h-4 text-gray-300 dark:text-gray-600" />
                </div>
              )}
              {renderItems(adminItems, "admin")}
            </div>
          )}
        </div>
      </aside>
    </>
  );
};

export default DashboardSidebar;