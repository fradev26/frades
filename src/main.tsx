import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import "./i18n"; // Initialize i18n

window.addEventListener("vite:preloadError", (e) => {
  try {
    if (sessionStorage.getItem("frades-chunk-reload")) return;
    sessionStorage.setItem("frades-chunk-reload", "1");
  } catch {
    /* ignore */
  }
  try {
    e.preventDefault();
  } catch {
    /* ignore */
  }
  window.location.reload();
});

createRoot(document.getElementById("root")!).render(<App />);

try {
  window.setTimeout(() => {
    try {
      sessionStorage.removeItem("frades-sw-heal");
      sessionStorage.removeItem("frades-chunk-reload");
    } catch {
      /* ignore */
    }
  }, 5000);
} catch {
  /* ignore */
}
