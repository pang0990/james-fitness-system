import { brandVisualPath } from "./brand-visual";
/** Original lightweight decorative vector assets; no external image requests. */
export function PlanArtwork(){
  return <svg className="desktop-plan-art" viewBox="0 0 340 190" aria-hidden="true" focusable="false">
    <path d="M340 0H170L118 190H340Z" fill="#c8dbba" opacity=".45"/>
    <path d="M340 0H287L156 190H230Z" fill="#b4cfa3" opacity=".45"/>
    <path d="M340 16C208 23 184 107 340 164" fill="none" stroke="#f7faf4" strokeWidth="2" opacity=".75"/>
    <path d="M340 40C243 45 218 109 340 143" fill="none" stroke="#f7faf4" strokeWidth="2" opacity=".75"/>
    <circle cx="278" cy="61" r="23" fill="none" stroke="#f7faf4" strokeWidth="2" opacity=".8"/>
  </svg>;
}
export function EmptyTrendArtwork(){
  return <svg className="jfs-empty-trend-art" viewBox="0 0 88 64" aria-hidden="true" focusable="false">
    <rect x="12" y="6" width="64" height="52" rx="10" fill="#e1ead7"/>
    <path d="M25 17V46H64" fill="none" stroke="#78996a" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M34 37H55M34 28H59" stroke="#9fb596" strokeWidth="1.6" strokeDasharray="3 4" strokeLinecap="round"/>
    <circle cx="64" cy="16" r="8" fill="#f4f5f3" stroke="#78996a"/>
    <path d="M64 12V20M60 16H68" stroke="#78996a" strokeWidth="1.5" strokeLinecap="round"/>
  </svg>;
}

/** Decorative training brand geometry — never an exercise demonstration. */
export function TrainingBrandArtwork(){const desktop=brandVisualPath("VIS-016"),mobile=brandVisualPath("VIS-017");return <>{desktop&&mobile?<picture className="rc03-brand-banner rc03-photo-banner" aria-hidden="true"><source media="(max-width:1023px)" srcSet={mobile}/><img src={desktop} alt="" decoding="async"/></picture>:<svg className="rc03-brand-banner" viewBox="0 0 360 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><path d="M360 0H214L92 180H360Z" fill="#c8dbba" opacity=".65"/><path d="M360 0H303L174 180H258Z" fill="#a7c695" opacity=".55"/><path d="M360 28Q203 28 269 180M360 52Q245 54 291 180" stroke="#fff" strokeWidth="1.6" fill="none" opacity=".65"/><circle cx="290" cy="52" r="25" fill="none" stroke="#f7faf4" strokeWidth="2" opacity=".65"/></svg>}</>;}
