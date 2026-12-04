import Link from "next/link";
import { BrandVisual } from "./brand-visual";
import { BookOpen, ChevronRight, Dumbbell, Utensils } from "lucide-react";

const entries = [
  { href: "/training/exercises", title: "動作資料庫", description: "按肌群與器材找到適合的訓練動作", Icon: Dumbbell, visual: "VIS-006" },
  { href: "/knowledge", title: "健身誌", description: "閱讀訓練、營養與恢復的實用知識", Icon: BookOpen, visual: "VIS-004" },
  { href: "/nutrition/recipes", title: "食譜", description: "探索日常健康料理與備餐靈感", Icon: Utensils, visual: "VIS-008" },
] as const;

export function MobileExplore() {
  return <div className="daily-page rc04-explore" data-testid="mobile-explore">
    <header className="rc04-explore-header"><span className="workspace-label">EXPLORE</span><h1>探索你的健康日常</h1><p>從訓練動作、健身知識到日常料理，找到下一步想學習的內容。</p></header><div className="rc04-explore-grid" aria-label="內容分類">
    {entries.map(({href,title,description,Icon,visual}) => <Link key={href} href={href} className="card mobile-explore-entry">
      <BrandVisual id={visual} className="rc04-explore-image" fallback={<span className="rc04-explore-icon"><Icon size={30} aria-hidden="true" /></span>}/>
      <div><h2>{title}</h2><span className="muted">{description}</span><span className="rc045-explore-action">開始探索</span></div>
      <ChevronRight size={18} aria-hidden="true" />
    </Link>)}</div>
  </div>;
}
