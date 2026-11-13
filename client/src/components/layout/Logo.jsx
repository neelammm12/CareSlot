import { Link } from "react-router-dom";
import { site } from "../../config/site.js";

export default function Logo({ className = "" }) {
  return <Link className={`logo ${className}`} to="/" aria-label={`${site.name} home`}>
    <img src="/favicon.svg" width="34" height="34" alt="" />
    <span>{site.name}</span>
  </Link>;
}
