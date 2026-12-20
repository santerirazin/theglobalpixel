export default function BrandMark({className}:{className?:string}) {
  return <svg className={className} viewBox="0 0 64 64" fill="none" aria-hidden="true">
    <rect x="10" y="14" width="20" height="15" rx="3" fill="currentColor"/>
    <rect x="34" y="14" width="20" height="15" rx="3" fill="currentColor"/>
    <rect x="10" y="34" width="20" height="15" rx="3" fill="currentColor"/>
    <rect x="34" y="34" width="20" height="15" rx="3" fill="currentColor"/>
  </svg>;
}
