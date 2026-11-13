import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { Bell, Menu, Moon, Sun, X, LogOut, UserRound } from "lucide-react";
import { site } from "../../config/site.js";
import { signOut } from "../../store/auth.js";
import { fullName } from "../../lib/format.js";
import Avatar from "../ui/Avatar.jsx";
import Logo from "./Logo.jsx";

function ThemeToggle() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));
  useEffect(() => {
    const preference = matchMedia("(prefers-color-scheme: dark)");
    const follow = ({ matches }) => {
      if (localStorage.getItem("careslot-theme")) return;
      document.documentElement.classList.toggle("dark", matches);
      setDark(matches);
    };
    preference.addEventListener("change", follow);
    return () => preference.removeEventListener("change", follow);
  }, []);

  function toggle() {
    document.documentElement.classList.toggle("dark", !dark);
    localStorage.setItem("careslot-theme", dark ? "light" : "dark");
    setDark(!dark);
  }
  return <button className="icon-button theme-button" type="button" aria-label={dark ? "Switch to light theme" : "Switch to dark theme"} onClick={toggle}>
    <AnimatePresence initial={false} mode="popLayout">
      <motion.span key={dark ? "sun" : "moon"} initial={{ opacity: 0, rotate: -25 }} animate={{ opacity: 1, rotate: 0 }} exit={{ opacity: 0, rotate: 25 }}>
        {dark ? <Sun size={18} /> : <Moon size={18} />}
      </motion.span>
    </AnimatePresence>
  </button>;
}

export default function Navbar() {
  const { user } = useSelector((state) => state.auth);
  const count = useSelector((state) => state.notifications.count);
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    const close = (event) => { if (event.key === "Escape") setOpen(false); };
    if (open) document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [open]);

  const links = user ? [...site.navigation, user.isAdmin ? { label: "Admin console", to: "/dashboard" } : site.accountNavigation[0]] : site.navigation;
  const logout = () => {
    dispatch(signOut());
    setOpen(false);
    navigate("/");
  };

  return <header className="site-header">
    <div className="site-nav">
      <Logo />
      <LayoutGroup>
        <nav className="desktop-links" aria-label="Main navigation">
          {links.map(({ label, to }) => <NavLink key={to} to={to} end={to === "/"}>
            {({ isActive }) => <>{isActive && <motion.span className="nav-indicator" layoutId="nav-indicator" transition={{ type: "spring", stiffness: 410, damping: 35 }} />}<span>{label}</span></>}
          </NavLink>)}
        </nav>
      </LayoutGroup>
      <div className="nav-actions">
        <ThemeToggle />
        {user ? <>
          <Link className="icon-button bell-link" to="/notifications" aria-label={count ? `Notifications, ${count} unread` : "Notifications"}>
            <Bell size={19} />
            {count > 0 && <motion.span key={count} className="bell-count" initial={{ scale: 0.6 }} animate={{ scale: 1 }}>{Math.min(count, 99)}</motion.span>}
          </Link>
          <button className="nav-account" type="button" onClick={() => setOpen(!open)} aria-label="Account and navigation" aria-expanded={open} aria-controls="nav-menu">
            <Avatar name={fullName(user)} src={user.pic} size={33} />
          </button>
        </> : <>
          <Link className="button button-primary desktop-auth" to="/login">Sign in</Link>
          <button className="icon-button mobile-nav-trigger" type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="nav-menu" aria-label="Toggle navigation">
            {open ? <X size={21} /> : <Menu size={21} />}
          </button>
        </>}
      </div>
      <AnimatePresence>
        {open && <motion.nav id="nav-menu" className="nav-menu" aria-label="Account and mobile navigation"
          initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
          {links.map(({ label, to }, index) => <motion.div className="menu-mobile-link" key={to}
            initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.035 }}>
            <NavLink end={to === "/"} to={to} onClick={() => setOpen(false)}>{label}</NavLink>
          </motion.div>)}
          {user ? <>
            <Link to="/profile" onClick={() => setOpen(false)}><UserRound size={17} /> Profile</Link>
            {!user.isAdmin && <Link to="/apply" onClick={() => setOpen(false)}>List your practice</Link>}
            <button type="button" onClick={logout}><LogOut size={17} /> Sign out</button>
          </> : <Link to="/login" onClick={() => setOpen(false)}>Sign in</Link>}
        </motion.nav>}
      </AnimatePresence>
    </div>
  </header>;
}
