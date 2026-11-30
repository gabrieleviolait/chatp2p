if (new URLSearchParams(location.search).has("legacy") || location.protocol === "capacitor:" || (location.hostname === "localhost" && globalThis.Capacitor?.isNativePlatform?.())) {
  import("./main.js").then(()=>{const a=document.createElement("a");a.href=location.pathname;a.textContent="Modalità online";document.querySelector(".site-footer")?.append(" · ",a);});
} else {
  import("./online.js");
}
