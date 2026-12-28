import { createRoot } from "react-dom/client";
import "@fontsource/noto-serif/latin-700.css";
import "@fontsource/noto-naskh-arabic/arabic-700.css";
import "@fontsource/plus-jakarta-sans/latin-400.css";
import "@fontsource/plus-jakarta-sans/latin-500.css";
import "@fontsource/plus-jakarta-sans/latin-700.css";
import "@fontsource/ibm-plex-sans-arabic/arabic-400.css";
import "@fontsource/ibm-plex-sans-arabic/arabic-500.css";
import "@fontsource/ibm-plex-sans-arabic/arabic-700.css";
import "@phosphor-icons/web/bold";
import "@phosphor-icons/web/fill";
import "@phosphor-icons/web/duotone";
import "./app.css";
import { App } from "./App";
import { startSync } from "./cloud/sync";
import { shelf } from "./cloud/shelf";
import { Site } from "./site/Site";

/* One build, two faces. The Android app and phones get the app; a computer gets the site, with the same app running inside it. */
const q = new URLSearchParams(location.search), native = !!(window as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.(), app = native || q.has("app") || (innerWidth < 1000 && !q.has("site"));
if (app) startSync(shelf);
createRoot(document.getElementById("root")!).render(app ? <App /> : <Site />);
