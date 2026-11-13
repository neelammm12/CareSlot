import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import { BrowserRouter } from "react-router-dom";
import { MotionConfig } from "motion/react";
import { Toaster } from "sonner";
import { store } from "./store/index.js";
import { refreshSession } from "./store/auth.js";
import { refreshMeta } from "./store/meta.js";
import App from "./App.jsx";
import "./index.css";

store.dispatch(refreshSession());
store.dispatch(refreshMeta());

createRoot(document.getElementById("root")).render(
  <Provider store={store}>
    <BrowserRouter>
      <MotionConfig reducedMotion="user">
        <App />
        <Toaster position="bottom-right" closeButton toastOptions={{
          style: { background: "var(--surface)", color: "var(--ink)", borderColor: "var(--line-strong)" },
        }} />
      </MotionConfig>
    </BrowserRouter>
  </Provider>,
);
