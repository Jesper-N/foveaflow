import {
  defaultLocale,
  languageOptions,
  localeAliases,
  localeCookieMaxAge,
  localeCookieName,
} from "./i18n.svelte";

const cfg = JSON.stringify({
  a: localeAliases,
  d: defaultLocale,
  k: localeCookieName,
  l: languageOptions.map((o) => o.locale),
  m: localeCookieMaxAge,
});

export const localeBootScript = `(()=>{const c=${cfg},r=v=>{if(!v)return null;const s=String(v).replace(/_/g,"-");if(c.l.includes(s))return s;const x=s.toLowerCase(),p=x.split("-");return c.l.includes(p[0])?p[0]:c.a[x]||c.a[p[0]+"-"+p[1]]||c.a[p[0]]||null};let st=null,ck=null;try{st=localStorage.getItem(c.k)}catch{}const cp=c.k+"=",m=document.cookie.split(";").map(s=>s.trim()).find(s=>s.startsWith(cp));if(m)try{ck=decodeURIComponent(m.slice(cp.length))}catch{}const nav=(Array.isArray(navigator.languages)?navigator.languages:[]).concat(navigator.language).map(r).find(Boolean)||null;const sl=r(st),loc=r(ck)||sl||nav||c.d;document.documentElement.lang=loc;if(loc!==c.d){document.documentElement.dataset.i18nPending="true";setTimeout(()=>delete document.documentElement.dataset.i18nPending,2500)}if(sl||loc!==c.d)try{document.cookie=cp+encodeURIComponent(loc)+"; Path=/; Max-Age="+c.m+"; SameSite=Lax"+(location.protocol==="https:"?"; Secure":"")}catch{}})();`;
