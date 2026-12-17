/** Shared by the inline <head> script (server) and the sidebar store (client). No "use client" here. */
export const XL = 1280
export const KEY_XL = "zolie-sidebar-xl"

/** Runs inline in <head> before first paint: keep in sync with resolve() in sidebar-state.ts. */
export const SIDEBAR_BOOT_SCRIPT = `(function(){var d=document.documentElement,w=window.innerWidth,x=null;try{x=localStorage.getItem("${KEY_XL}")}catch(e){}d.setAttribute("data-sidebar",w>=${XL}?(x==="collapsed"?"collapsed":"expanded"):"collapsed")})()`
