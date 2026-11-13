import {
  CalendarDays, ClipboardCheck, LayoutGrid, Mail, Stethoscope, UsersRound,
} from "lucide-react";
import { NavLink, Route, Routes } from "react-router-dom";
import AdminOverview from "../components/dashboard/AdminOverview.jsx";
import {
  AdminApplications, AdminDoctors, AdminMessages, AdminUsers, AdminVisits,
} from "../components/dashboard/AdminSections.jsx";
import { useAdminData } from "../components/dashboard/adminData.js";
import { site } from "../config/site.js";
import "../components/dashboard/dashboard.css";

const icons = {
  overview: LayoutGrid,
  users: UsersRound,
  doctors: Stethoscope,
  applications: ClipboardCheck,
  visits: CalendarDays,
  messages: Mail,
};

export default function Dashboard() {
  const overview = useAdminData("/admin/overview");
  const refreshOverview = overview.reload;

  return (
    <div className="container admin-shell">
      <aside className="admin-sidebar">
        <p className="eyebrow admin-sidebar-title">Admin console</p>
        <nav aria-label="Admin console">
          {site.adminNavigation.map(({ id, label, to, badge }) => {
            const Icon = icons[id];
            const count = overview.data?.totals[badge];
            return (
              <NavLink key={id} to={to} end className="admin-nav-link">
                <Icon size={18} aria-hidden="true" />
                <span>{label}</span>
                {!!count && <span className="admin-nav-count">{count}</span>}
              </NavLink>
            );
          })}
        </nav>
      </aside>
      <div className="admin-main">
        <Routes>
          <Route index element={<AdminOverview overview={overview} />} />
          <Route path="users" element={<AdminUsers onChange={refreshOverview} />} />
          <Route path="doctors" element={<AdminDoctors onChange={refreshOverview} />} />
          <Route path="applications" element={<AdminApplications onChange={refreshOverview} />} />
          <Route path="visits" element={<AdminVisits onChange={refreshOverview} />} />
          <Route path="messages" element={<AdminMessages onChange={refreshOverview} />} />
          <Route path="*" element={<><h1>Page unavailable</h1><NavLink to="/dashboard">Return to overview</NavLink></>} />
        </Routes>
      </div>
    </div>
  );
}
