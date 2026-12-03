import Link from "next/link";
import { BookOpen, ChevronRight, Dumbbell, Utensils } from "lucide-react";

const entries = [
  { href: "/training/exercises", title: "動作資料庫", description: "肌群與器材", Icon: Dumbbell },
  { href: "/knowledge", title: "健身誌", description: "訓練、營養與恢復", Icon: BookOpen },
  { href: "/nutrition/recipes", title: "食譜", description: "料理與備餐", Icon: Utensils },
] as const;

export function MobileExplore() {
  return <div className="daily-page rc04-explore" data-testid="mobile-explore">
    <header className="rc04-explore-header"><h1>Explore.</h1><p>動作・健身知識・健康食譜</p></header><div className="rc04-explore-grid">
    {entries.map(({href,title,description,Icon}) => <Link key={href} href={href} className="card mobile-explore-entry">
      <span className="rc04-explore-icon"><Icon size={30} aria-hidden="true" /></span>
      <div><h2>{title}</h2><span className="muted">{description}</span></div>
      <ChevronRight size={18} aria-hidden="true" />
    </Link>)}</div>
  </div>;
}
