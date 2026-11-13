import { Heart } from "lucide-react";
import { useState } from "react";
import { useDispatch, useSelector, useStore } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import api, { errorMessage, sessionToken } from "../../lib/api.js";
import { setUser } from "../../store/auth.js";

// Serialize toggles because each response contains the entire saved list.
let pending = Promise.resolve();

export default function FavoriteButton({ doctor, label = false }) {
  const dispatch = useDispatch();
  const store = useStore();
  const navigate = useNavigate();
  const { pathname, search, hash } = useLocation();
  const user = useSelector((state) => state.auth.user);
  const saved = user?.favorites?.includes(doctor._id) ?? false;
  const [busy, setBusy] = useState(false);

  async function toggle() {
    if (!user) {
      navigate(`/login?${new URLSearchParams({ next: pathname + search + hash })}`);
      return;
    }
    setBusy(true);
    const token = sessionToken();
    const request = pending.then(() => token && token === sessionToken() ? api.post(`/users/me/favorites/${doctor._id}`) : null);
    pending = request.catch(() => {});
    try {
      const response = await request;
      const currentUser = store.getState().auth.user;
      if (response && currentUser?._id === user._id && token === sessionToken()) {
        dispatch(setUser({ ...currentUser, favorites: response.data.favorites }));
        toast.success(response.data.saved ? "Doctor saved" : "Doctor removed from saved");
      }
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  const title = saved ? "Remove saved doctor" : user ? "Save doctor" : "Sign in to save doctor";
  return (
    <button
      type="button"
      className={`booking-favorite ${label ? "booking-favorite-label" : ""}`}
      aria-label={title}
      aria-pressed={saved}
      title={title}
      disabled={busy}
      onClick={toggle}
    >
      <Heart size={18} fill={saved ? "currentColor" : "none"} aria-hidden="true" />
      {label && <span>{saved ? "Saved" : "Save"}</span>}
    </button>
  );
}
