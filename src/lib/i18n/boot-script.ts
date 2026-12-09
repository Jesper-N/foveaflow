import {
  defaultLocale,
  localeCookieMaxAge,
  localeCookieName,
  localeLookup,
} from "./locales";

const config = JSON.stringify({
  d: defaultLocale,
  k: localeCookieName,
  m: localeLookup,
  x: localeCookieMaxAge,
});

export const localeBootScript = `(()=>{const c=${config},r=v=>{if(!v)return null;const p=String(v).replace(/_/g,"-").toLowerCase().split("-");return c.m[p.join("-")]||c.m[p[0]+"-"+p[1]]||c.m[p[0]]||null};let st=null,ck=null;try{st=localStorage.getItem(c.k)}catch{}const cp=c.k+"=",m=document.cookie.split(";").map(s=>s.trim()).find(s=>s.startsWith(cp));if(m)try{ck=decodeURIComponent(m.slice(cp.length))}catch{}const nav=(Array.isArray(navigator.languages)?navigator.languages:[]).concat(navigator.language).map(r).find(Boolean)||null;const sl=r(st),loc=r(ck)||sl||nav||c.d;document.documentElement.lang=loc;if(loc!==c.d){document.documentElement.dataset.i18nPending="true";setTimeout(()=>delete document.documentElement.dataset.i18nPending,2500)}if(sl||loc!==c.d)try{document.cookie=cp+encodeURIComponent(loc)+"; Path=/; Max-Age="+c.x+"; SameSite=Lax"+(location.protocol==="https:"?"; Secure":"")}catch{}})();`;
