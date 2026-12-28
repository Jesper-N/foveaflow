import { defaultLocale, localeLookup, localeStorageKey } from "./locales";

const config = JSON.stringify({
  d: defaultLocale,
  k: localeStorageKey,
  m: localeLookup,
});

// Resolves saved localStorage locale (falling back to navigator.languages), applies lang before first paint
// on interactive pages, and preloads that page's scoped dictionary chunks for non-English locales.
export const localeBootScript = `(()=>{const c=${config},g=k=>Object.hasOwn(c.m,k)?c.m[k]:null,r=v=>{if(!v)return null;const s=String(v).trim();if(!s)return null;const p=s.replace(/_/g,"-").toLowerCase().split("-");return g(p.join("-"))||(p.length>1?g(p[0]+"-"+p[1]):null)||g(p[0])||null};let st=null;try{st=localStorage.getItem(c.k)}catch{}const nav=(Array.isArray(navigator.languages)?navigator.languages:[]).concat(navigator.language).map(r).find(Boolean)||null;const loc=r(st)||nav||c.d;const el=document.querySelector('meta[name="ff-i18n-chunks"]');if(el?.content==="none")return;document.documentElement.lang=loc;if(loc!==c.d){document.documentElement.dataset.i18nPending="true";setTimeout(()=>delete document.documentElement.dataset.i18nPending,2500);addEventListener("pagereveal",e=>{if(document.documentElement.dataset.i18nPending==="true")e.viewTransition?.skipTransition()},{once:true});try{const ch=el?.content?JSON.parse(el.content):null;const urls=ch&&Object.hasOwn(ch,loc)?ch[loc]:null;if(Array.isArray(urls)){for(const u of urls){const l=document.createElement("link");l.rel="modulepreload";l.href=u;document.head.appendChild(l)}}}catch{}}})();`;
