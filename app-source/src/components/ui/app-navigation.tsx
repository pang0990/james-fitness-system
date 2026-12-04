"use client";

import Link from "next/link";
import { Activity, BookOpen, Compass, Dumbbell, Home, LibraryBig, Settings, Utensils, type LucideIcon } from "lucide-react";

export const primaryNavigation: ReadonlyArray<{
  path: "today" | "nutrition" | "training" | "progress";
  label: string;
  zh: string;
  icon: LucideIcon;
}> = [
  { path: "today", label: "Today", zh: "今日", icon: Home },
  { path: "nutrition", label: "Journal", zh: "每日紀錄", icon: Utensils },
  { path: "training", label: "Training", zh: "訓練", icon: Dumbbell },
  { path: "progress", label: "Insights", zh: "長期趨勢", icon: Activity },
];

export function AppSidebar({ section, path = section }: { section: string; path?: string }) {
  const selectedContent = path.startsWith("training/exercises") ? "/training/exercises" : path.startsWith("nutrition/recipes") ? "/nutrition/recipes" : ["knowledge","learn"].includes(section) ? "/knowledge" : section==="settings" ? "/settings" : section==="explore" ? "/explore" : "";
  return (
    <aside className="sidebar" aria-label="主要導覽側欄">
      <Link href="/today" className="brand" aria-label="James Fitness System，返回 Today">
        <div className="brand-mark" aria-hidden="true">J</div>
        <div>
          <strong>JAMES</strong>
          <small>FITNESS SYSTEM</small>
        </div>
      </Link>
      <nav aria-label="桌面主導覽">
        {primaryNavigation.map(({ path, label, icon: Icon }) => (
          <Link
            className={`nav-item ${!selectedContent && section === path ? "active" : ""}`}
            href={"/" + path}
            key={path}
            aria-label={label}
            aria-current={!selectedContent && section === path ? "page" : undefined}
            title={label}
          >
            <Icon size={17} aria-hidden="true" />
            <span className="rail-label">{label}</span>
          </Link>
        ))}
      </nav>
      <nav className="desktop-v06-only desktop-v06-content-nav" aria-label="桌面內容導覽">
        {([
          ["/explore", "Explore", Compass],
          ["/training/exercises", "動作資料庫", LibraryBig],
          ["/knowledge", "健身誌", BookOpen],
          ["/nutrition/recipes", "食譜", Utensils],
          ["/settings", "設定", Settings],
        ] as const).map(([href, label, Icon]) => <Link key={href} href={href} className={`nav-item ${selectedContent===href?"active":""}`} aria-current={selectedContent===href?"page":undefined}>
          <Icon size={18} aria-hidden="true" /><span className="rail-label">{label}</span>
        </Link>)}
      </nav>
    </aside>
  );
}

export function AppBottomNavigation({ section, path = section }: { section: string; path?: string }) {
  const content = section === "explore" || section === "knowledge" || section === "learn" || path.startsWith("training/exercises") || path.startsWith("nutrition/recipes");
  return (
    <nav className="bottom-nav" aria-label="手機主導覽">
      {primaryNavigation.map(({ path, label, icon: Icon }) => (
        <Link
          key={path}
          href={"/" + path}
          className={!content && section === path ? "active" : ""}
          aria-current={!content && section === path ? "page" : undefined}
        >
          <Icon size={20} aria-hidden="true" />
          {label}
        </Link>
      ))}
      <Link href="/explore" className={content ? "active" : ""} aria-current={content ? "page" : undefined}>
        <Compass size={20} aria-hidden="true" />
        Explore
      </Link>
    </nav>
  );
}
