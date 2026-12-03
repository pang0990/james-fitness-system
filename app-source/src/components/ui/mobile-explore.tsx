import Link from "next/link";
import { BookOpen, ChevronRight, Dumbbell, Utensils } from "lucide-react";

const entries = [
  { href: "/training/exercises", title: "動作資料庫", description: "肌群與器材", Icon: Dumbbell },
  { href: "/knowledge", title: "健身誌", description: "訓練、營養與恢復", Icon: BookOpen },
  { href: "/nutrition/recipes", title: "食譜", description: "料理與備餐", Icon: Utensils },
] as const;

export function MobileExplore() {
  return <div className="daily-page" data-testid="mobile-explore">
    <h1>Explore.</h1>
    {entries.map(({href,title,description,Icon}) => <Link key={href} href={href} className="card mobile-explore-entry">
      <Icon size={24} aria-hidden="true" />
      <div><h2>{title}</h2><span className="muted">{description}</span></div>
      <ChevronRight size={18} aria-hidden="true" />
    </Link>)}
  </div>;
}
