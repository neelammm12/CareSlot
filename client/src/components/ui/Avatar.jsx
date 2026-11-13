import { useState } from "react";

const colors = ["#DCECE1", "#EAE4D4", "#DDE9EB", "#F4DDD6", "#E2EBCF", "#EBE2D9"];

export default function Avatar({ name = "", src, size = 44, className = "" }) {
  const [failed, setFailed] = useState(null);
  const initials = name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
  const hash = Array.from(name).reduce((sum, char) => sum + char.codePointAt(0), 0);
  return <span className={`avatar ${className}`} style={{ width: size, height: size, backgroundColor: colors[hash % colors.length], fontSize: size * 0.32 }} aria-hidden="true">
    {src && failed !== src ? <img src={src} alt="" onError={() => setFailed(src)} /> : initials || "?"}
  </span>;
}
