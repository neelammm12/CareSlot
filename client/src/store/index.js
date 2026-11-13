import { configureStore } from "@reduxjs/toolkit";
import auth from "./auth.js";
import meta from "./meta.js";
import notifications from "./notifications.js";

export const store = configureStore({ reducer: { auth, meta, notifications } });
