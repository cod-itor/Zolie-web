/** Shared by the inline <head> script (server) and the sidebar store (client). No "use client" here. */
export const XL = 1280
export const KEY_XL = "zolie-sidebar-xl"

/**
 * Runs inline in <head> before first paint: keep in sync with resolve() in sidebar-state.ts.
 * Also sets <html data-rings="0|1"> from the stories strip's "zolie-has-rings:<uid>" memory, so the strip's
 * placeholder isn't painted (and then removed) on devices where the strip is known to be empty.
 */
export const SIDEBAR_BOOT_SCRIPT = `(function(){var d=document.documentElement,w=window.innerWidth,x=null;try{x=localStorage.getItem("${KEY_XL}")}catch(e){}d.setAttribute("data-sidebar",w>=${XL}?(x==="collapsed"?"collapsed":"expanded"):"collapsed");try{var r=null;for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k&&k.indexOf("zolie-has-rings:")===0)r=localStorage.getItem(k)==="1"?"1":r||"0"}if(r)d.setAttribute("data-rings",r)}catch(e){}})()`
