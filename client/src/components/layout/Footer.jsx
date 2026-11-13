import { Link } from "react-router-dom";
import { site } from "../../config/site.js";
import Logo from "./Logo.jsx";

export default function Footer() {
  return <footer className="site-footer">
    <div className="container">
      <div className="footer-grid">
        <div className="footer-brand"><Logo /><p>{site.tagline}</p></div>
        <nav aria-label="Explore"><h2>Explore</h2>{site.navigation.map(({ label, to }) => <Link key={to} to={to}>{label}</Link>)}<Link to="/#contact">Contact</Link></nav>
        <nav aria-label="Your account"><h2>Account</h2><Link to="/login">Sign in</Link>{site.accountNavigation.map(({ label, to }) => <Link key={to} to={to}>{label}</Link>)}</nav>
      </div>
      <p className="footer-note">{site.name} is a booking service and does not provide medical advice. In an emergency, call your local emergency services.</p>
    </div>
  </footer>;
}
