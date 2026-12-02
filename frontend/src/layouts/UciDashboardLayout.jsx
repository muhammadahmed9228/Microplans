import { useDispatch } from "react-redux";
import { useEffect, useState } from "react";
import { logoutUser } from "../features/auth/store/authSlice";
import { bootstrapContext, clearContext } from "../features/context/store/contextSlice";
import {
  Routes,
  Route,
  Link,
  useNavigate,
  useLocation,
} from "react-router-dom";
import CampaignListPage from "../features/campaigns/pages/CampaignListPage";
import CampaignHistoryPage from "../features/campaigns/pages/CampaignHistoryPage";
import AicManagementPage from "../features/aics/pages/AicManagementPage";
import AreaManagementPage from "../features/areas/pages/AreaManagementPage"
import AmpReviewPage from "../features/amp/pages/AmpReviewPage";
import UcmpPage from "../features/ucmp/pages/UcmpPage"
import CampaignActivationPage from "../features/campaigns/pages/CampaignActivationPage";
import Form2BPage from "../features/form2b/pages/Form2BPage";
import ProfilePage from "../features/profile/pages/ProfilePage";
import DashboardHeader from "../components/layouts/DashboardHeader";
import ScrollToTopButton from "../components/shared/ScrollToTopButton";
import { useTranslation } from "react-i18next";
import "../i18n/i18n";
import LangToggle from "../i18n/LangToggle";

const SidebarIcon = ({ name }) => {
  const paths = {
    campaigns: <><path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5v-13Z" /><path d="M8 8h8M8 12h8M8 16h5" /></>,
    manageAics: <><circle cx="9" cy="8" r="3" /><circle cx="17" cy="10" r="2" /><path d="M3.5 19a5.5 5.5 0 0 1 11 0M14 17a4 4 0 0 1 6.5 2" /></>,
    manageAreas: <><path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z" /><path d="m4 7.5 8 4.5 8-4.5M12 12v9" /></>,
    ucmp: <><path d="M6 3h9l3 3v15H6z" /><path d="M14 3v4h4M9 12h6M9 16h6" /></>,
    ampReviewNav: <><path d="M5 4h14v16H5z" /><path d="m8 12 2.5 2.5L16 9M8 7h8M8 17h5" /></>,
    campaignActivation: <><path d="M13 3 6 13h5l-1 8 7-10h-5l1-8Z" /></>,
    form2b: <><path d="M6 3h9l3 3v15H6z" /><path d="M14 3v4h4M9 12h6M9 16h6" /></>,
    campaignHistory: <><path d="M12 7v5l3 2" /><circle cx="12" cy="12" r="8" /><path d="M4 6V3M4 3h3" /></>,
    profile: <><circle cx="12" cy="8" r="3" /><path d="M5 20a7 7 0 0 1 14 0" /></>,
  };

  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 shrink-0">
      {paths[name]}
    </svg>
  );
};

const UciDashboardLayout = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    dispatch(bootstrapContext());
  }, [dispatch]);

  useEffect(() => {
    if (!sidebarOpen) return undefined;
    const closeOnEscape = event => { if (event.key === "Escape") setSidebarOpen(false); };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [sidebarOpen]);

  const handleLogout = async () => {
    await dispatch(logoutUser());
    dispatch(clearContext());
    navigate("/login");
  };

  const navItems = [
    { key: "campaigns", path: "/dashboard/uci" },
    { key: "manageAics", path: "/dashboard/uci/aics" },
    { key: "manageAreas", path: "/dashboard/uci/areas" },
    { key: "ucmp", path: "/dashboard/uci/ucmp" },
    { key: "ampReviewNav", path: "/dashboard/uci/amp-reviews" },
    { key: "campaignActivation", path: "/dashboard/uci/activation", separator: true },
    { key: "form2b", path: "/dashboard/uci/form2b" },
    { key: "campaignHistory", path: "/dashboard/uci/history", separator: true },
    { key: "My Profile", path: "/dashboard/uci/profile", icon: "profile", separator: true },
  ];

  return (
    <div className="portal-theme portal-uci min-h-screen bg-slate-100 flex flex-col md:flex-row">
      {/* Sidebar */}
      <div className="relative w-full shrink-0 bg-[#008C95] text-white shadow-md md:min-h-screen md:w-64">
        <div className="border-b border-white/20 px-3 py-3 sm:px-6 md:p-6">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <button type="button" onClick={() => setSidebarOpen(open => !open)} aria-label="Menu" aria-expanded={sidebarOpen} aria-controls="uci-sidebar-nav" className="shrink-0 rounded-md border border-white/25 p-1.5 text-white hover:bg-white/10 md:hidden">
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="h-5 w-5"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
              </button>
              <h1 className="truncate text-sm font-bold text-white sm:text-xl">{t("uciPortal")}</h1>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <LangToggle variant="sidebar-teal" />
              <button type="button" onClick={handleLogout} className="inline-flex items-center gap-1 rounded-md border border-white/25 px-2 py-1.5 text-[11px] font-semibold text-white hover:bg-white/10 md:hidden">
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4"><path d="M10 17l5-5-5-5M15 12H3M21 3v18" /></svg>
                <span>{t("logout")}</span>
              </button>
            </div>
          </div>
        </div>
        {sidebarOpen && <button type="button" aria-label="Close menu" onClick={() => setSidebarOpen(false)} className="fixed inset-0 z-[60] bg-black/40 md:hidden" />}
        <nav id="uci-sidebar-nav" className={`${sidebarOpen ? "visible translate-x-0" : "invisible -translate-x-full rtl:translate-x-full"} fixed inset-y-0 start-0 z-[70] flex w-72 max-w-[85vw] flex-col gap-2 overflow-y-auto bg-[#008C95] p-3 shadow-xl transition-transform sm:p-4 md:visible md:static md:z-auto md:w-auto md:max-w-none md:translate-x-0 md:rtl:translate-x-0 md:overflow-visible md:bg-transparent md:p-4 md:shadow-none`}>
          <button type="button" onClick={() => setSidebarOpen(false)} className="min-h-11 self-end rounded border border-white/25 px-3 text-sm text-white md:hidden" aria-label="Close menu">✕</button>
          {navItems.map((item) => (
            <Link
              key={item.key}
              to={item.path}
              onClick={() => setSidebarOpen(false)}
              className={`flex min-w-0 shrink-0 items-center gap-3 overflow-hidden whitespace-nowrap rounded-md px-3 py-2 text-sm sm:px-4 sm:text-base ${item.separator ? "border-l border-white/25 pl-4 md:mt-3 md:border-l-0 md:border-t md:pt-4" : ""} ${location.pathname === item.path
                ? "bg-white/20 text-white font-semibold ring-1 ring-inset ring-white/20"
                : "text-white/90 hover:bg-black/10 hover:text-white"
                }`}
            >
              <SidebarIcon name={item.icon || item.key} />
              <span className="min-w-0 truncate">{t(item.key)}</span>
            </Link>
          ))}
        </nav>
      </div>

      {/* Main Content Area */}
      <main id="uci-dashboard-content" className={`min-w-0 flex-1 ${location.pathname === "/dashboard/uci/ucmp" ? "overflow-x-clip" : "overflow-x-hidden overflow-y-auto"}`}><DashboardHeader accent="teal" onLogout={handleLogout} showLanguageToggle={false} mobileCollapsible hideLogoutOnMobile sticky={false} /><div className="p-3 pb-24 sm:p-4 sm:pb-24 md:p-6 md:pb-24 lg:p-8 lg:pb-24">
        <Routes>
          <Route path="/" element={<CampaignListPage />} />
          <Route path="/history" element={<CampaignHistoryPage />} />
          <Route path="/aics" element={<AicManagementPage />} />
          <Route path="/areas" element={<AreaManagementPage />} />
          <Route path="/amp-reviews" element={<AmpReviewPage />} />
          <Route path="/ucmp" element={<UcmpPage />} />
          <Route path="/activation" element={<CampaignActivationPage />} />
          <Route path="/form2b" element={<Form2BPage />} />
          <Route path="/profile" element={<ProfilePage />} />


        </Routes>
      </div></main><ScrollToTopButton targetId="uci-dashboard-content" fixedCorner />
    </div>
  );
};

export default UciDashboardLayout;
