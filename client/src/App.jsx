import { lazy, Suspense, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { motion } from "motion/react";
import Navbar from "./components/layout/Navbar.jsx";
import Footer from "./components/layout/Footer.jsx";
import Skeleton from "./components/ui/Skeleton.jsx";
import { refreshSession, safeNext } from "./store/auth.js";
import { refreshUnread } from "./store/notifications.js";
import { site } from "./config/site.js";

const Home = lazy(() => import("./pages/Home.jsx"));
const Doctors = lazy(() => import("./pages/Doctors.jsx"));
const DoctorProfile = lazy(() => import("./pages/DoctorProfile.jsx"));
const CareFinder = lazy(() => import("./pages/CareFinder.jsx"));
const Appointments = lazy(() => import("./pages/Appointments.jsx"));
const Notifications = lazy(() => import("./pages/Notifications.jsx"));
const Apply = lazy(() => import("./pages/Apply.jsx"));
const Profile = lazy(() => import("./pages/Profile.jsx"));
const Login = lazy(() => import("./pages/Login.jsx"));
const Register = lazy(() => import("./pages/Register.jsx"));
const Dashboard = lazy(() => import("./pages/Dashboard.jsx"));
const NotFound = lazy(() => import("./pages/NotFound.jsx"));

function LoadingPage() {
  return <div className="container page-shell" role="status" aria-label="Loading page">
    <Skeleton className="route-placeholder" />
  </div>;
}

function Guard({ access }) {
  const { user, status } = useSelector((state) => state.auth);
  const location = useLocation();
  if (status === "loading") return <LoadingPage />;
  if (access === "guest") {
    return user ? <Navigate replace to={safeNext(new URLSearchParams(location.search).get("next"), user.isAdmin ? "/dashboard" : "/appointments")} /> : <Outlet />;
  }
  if (!user) return <Navigate replace to={`/login?next=${encodeURIComponent(location.pathname + location.search + location.hash)}`} />;
  if (access === "admin" && !user.isAdmin) return <Navigate replace to="/appointments" />;
  if (access === "applicant" && user.isAdmin) return <Navigate replace to="/dashboard" />;
  return <Outlet />;
}

export default function App() {
  const dispatch = useDispatch();
  const userId = useSelector((state) => state.auth.user?._id);
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (!userId) return;
    function poll() {
      if (document.visibilityState === "visible") dispatch(refreshUnread());
    }
    function onVisible() {
      if (document.visibilityState !== "visible") return;
      poll();
      dispatch(refreshSession());
    }
    poll();
    const timer = setInterval(poll, 45_000);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [dispatch, userId]);

  useEffect(() => {
    if (!hash) window.scrollTo(0, 0);
    const titles = { doctors: "Find doctors", "care-finder": "Care finder", appointments: "My visits", notifications: "Notifications", apply: "List your practice", profile: "Profile", login: "Sign in", register: "Create account", dashboard: "Admin console" };
    const title = titles[pathname.split("/")[1]];
    document.title = title ? `${title} · ${site.name}` : site.name;
  }, [pathname, hash]);

  const isAuth = pathname === "/login" || pathname === "/register";
  return <>
    <a className="skip-link" href="#main-content">Skip to content</a>
    <Navbar />
    <main id="main-content" tabIndex={-1}>
      <motion.div key={pathname.startsWith("/dashboard") ? "/dashboard" : pathname}
        initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
        <Suspense fallback={<LoadingPage />}>
          <Routes>
            <Route index element={<Home />} />
            <Route path="doctors" element={<Doctors />} />
            <Route path="doctors/:id" element={<DoctorProfile />} />
            <Route path="care-finder" element={<CareFinder />} />
            <Route element={<Guard access="guest" />}>
              <Route path="login" element={<Login />} />
              <Route path="register" element={<Register />} />
            </Route>
            <Route element={<Guard access="user" />}>
              <Route path="appointments" element={<Appointments />} />
              <Route path="notifications" element={<Notifications />} />
              <Route path="profile" element={<Profile />} />
            </Route>
            <Route element={<Guard access="applicant" />}><Route path="apply" element={<Apply />} /></Route>
            <Route element={<Guard access="admin" />}><Route path="dashboard/*" element={<Dashboard />} /></Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </motion.div>
    </main>
    {!isAuth && !pathname.startsWith("/dashboard") && <Footer />}
  </>;
}
