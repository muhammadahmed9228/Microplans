import { useDispatch } from "react-redux";
import { logoutUser } from "../features/auth/store/authSlice";
import {
  Routes,
  Route,
  Link,
  useNavigate,
  useLocation,
} from "react-router-dom";
import TeamManagementPage from "../features/teams/pages/TeamManagementPage";
import ManageFieldDayPage from "../features/fieldDay/ManageFieldDayPage";
import GeographyManagementPage from "../features/geography/pages/GeographyManagementPage";
import AmpPage from "../features/amp/pages/AmpPage";
import OmpPage from "../features/omp/pages/OmpPage";
import Form2APage from "../features/form2a/pages/Form2APage";
import { useEffect, useState } from "react";
import { bootstrapContext, clearContext } from "../features/context/store/contextSlice";
import { useTranslation } from "react-i18next";
import "../i18n/i18n";
import LangToggle from "../i18n/LangToggle";
import ProfilePage from "../features/profile/pages/ProfilePage";
import DashboardHeader from "../components/layouts/DashboardHeader";
import ScrollToTopButton from "../components/shared/ScrollToTopButton";

const SidebarIcon = ({ name }) => {
  const paths = {
    fieldTeams: <><circle cx="9" cy="8" r="3" /><circle cx="17" cy="10" r="2" /><path d="M3.5 19a5.5 5.5 0 0 1 11 0M14 17a4 4 0 0 1 6.5 2" /></>,
    geography: <><path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z" /><path d="m4 7.5 8 4.5 8-4.5M12 12v9" /></>,
    areaMicroPlan: <><path d="M6 3h9l3 3v15H6z" /><path d="M14 3v4h4M9 12h6M9 16h6" /></>,
    operationalMicroPlan: <><path d="M6 3h9l3 3v15H6z" /><path d="M14 3v4h4M9 12h6M9 16h6" /></>,
    manageFieldDay: <><rect x="4" y="5" width="16" height="15" rx="1" /><path d="M8 3v4M16 3v4M4 10h16M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01" /></>,
    form2a: <><path d="M6 3h9l3 3v15H6z" /><path d="M14 3v4h4M9 12h6M9 16h6" /></>,
    profile: <><circle cx="12" cy="8" r="3" /><path d="M5 20a7 7 0 0 1 14 0" /></>,
  };

  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 shrink-0">
      {paths[name]}
    </svg>
  );
};

const AicDashboardLayout = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    dispatch(bootstrapContext());
  }, [dispatch]);

  const handleLogout = async () => {
    await dispatch(logoutUser("AIC"));
    dispatch(clearContext());
    navigate("/aic/login");
  };

  const navItems = [
    { key: "fieldTeams", path: "/dashboard/aic/teams" },
    { key: "geography", path: "/dashboard/aic/geography" },
    { key: "areaMicroPlan", path: "/dashboard/aic/amp" },
    { key: "operationalMicroPlan", path: "/dashboard/aic/omp" },
    { key: "manageFieldDay", path: "/dashboard/aic/field-days", separator: true },
    { key: "form2a", path: "/dashboard/aic/form2a" },
    { key: "My Profile", path: "/dashboard/aic/profile", separator: true },
  ];

  return (
    <div className="portal-theme portal-aic flex min-h-screen flex-col bg-slate-100 md:flex-row">
      <div className="relative w-full shrink-0 bg-[#173F70] text-white shadow-md md:min-h-screen md:w-64 md:shrink-0">
        <div className="border-b border-white/20 px-3 py-3 sm:px-6 md:p-6">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <button type="button" onClick={() => setSidebarOpen(open => !open)} aria-expanded={sidebarOpen} aria-controls="aic-sidebar-nav" className="shrink-0 rounded-md border border-white/25 p-1.5 text-white hover:bg-white/10 md:hidden">
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="h-5 w-5"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
              </button>
              <h1 className="truncate text-sm font-bold text-white sm:text-xl">{t("aicPortal")}</h1>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <LangToggle variant="sidebar-navy" />
              <button type="button" onClick={handleLogout} className="inline-flex items-center gap-1 rounded-md border border-white/25 px-2 py-1.5 text-[11px] font-semibold text-white hover:bg-white/10 md:hidden">
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4"><path d="M10 17l5-5-5-5M15 12H3M21 3v18" /></svg>
                <span>{t("logout")}</span>
              </button>
            </div>
        </div>
        </div>
        <nav id="aic-sidebar-nav" className={`${sidebarOpen ? "flex" : "hidden"} absolute left-0 top-full z-[60] max-h-[calc(100vh-4.5rem)] w-72 max-w-[85vw] flex-col gap-2 overflow-y-auto rounded-br-lg bg-[#173F70] p-3 shadow-xl sm:p-4 md:static md:flex md:max-h-none md:w-auto md:max-w-none md:overflow-visible md:rounded-none md:bg-transparent md:p-4 md:shadow-none`}>
          {navItems.map((item) => (
            <Link
              key={item.key}
              to={item.path}
              onClick={() => setSidebarOpen(false)}
              className={`flex min-w-0 shrink-0 items-center gap-3 overflow-hidden whitespace-nowrap rounded-md px-3 py-2 text-sm sm:px-4 sm:text-base ${item.separator ? "border-l border-white/25 pl-4 md:mt-3 md:border-l-0 md:border-t md:pt-4" : ""} ${location.pathname === item.path
                  ? "bg-white/20 text-white font-semibold ring-1 ring-inset ring-white/20"
                  : "text-white/90 hover:bg-black/15 hover:text-white"
                }`}
            >
              <SidebarIcon name={item.key === "My Profile" ? "profile" : item.key} />
              <span className="min-w-0 truncate">{t(item.key)}</span>
            </Link>
          ))}
        </nav>

      </div>
      <main id="aic-dashboard-content" className="min-w-0 flex-1 overflow-x-hidden overflow-y-auto"><DashboardHeader accent="navy" onLogout={handleLogout} showLanguageToggle={false} mobileCollapsible hideLogoutOnMobile /><div className="p-3 sm:p-4 md:p-6 lg:p-8">
        <Routes>
          <Route path="/field-days" element={<ManageFieldDayPage />} />
          <Route path="/teams" element={<TeamManagementPage />} />
          <Route path="/geography" element={<GeographyManagementPage />} />
          <Route path="/amp" element={<AmpPage />} />
          <Route path="/omp" element={<OmpPage />} />
          <Route path="/form2a" element={<Form2APage />} />
          <Route path="/profile" element={<ProfilePage />} />


        </Routes>
      </div></main><ScrollToTopButton targetId="aic-dashboard-content" />
    </div>
  );
};

export default AicDashboardLayout;
