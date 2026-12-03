import index from "@/content/brand-visuals.json";
import type { ReactNode } from "react";
const sources: Readonly<Record<string,string>> = index;
export function brandVisualPath(id:string):string|undefined {
  const asset=sources[id];
  return asset ? (process.env.NEXT_PUBLIC_BASE_PATH||"")+asset : undefined;
}
/** Display only assets present in the verified local import manifest. */
export function BrandVisual({id,className="",alt="",fallback}: {id:string;className?:string;alt?:string;fallback?:ReactNode}){
  const src=brandVisualPath(id);
  return src ? <img src={src} alt={alt} className={className} loading="lazy" decoding="async"/> : <>{fallback??null}</>;
}
