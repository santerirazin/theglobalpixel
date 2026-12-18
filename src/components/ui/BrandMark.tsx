export default function BrandMark({ className="" }: { className?:string }) {
  return <svg className={className} viewBox="0 0 64 64" aria-hidden="true">
    <rect x="4" y="4" width="28" height="28" fill="#dce7f7"/>
    <rect x="32" y="4" width="28" height="28" fill="#9eafc8"/>
    <rect x="4" y="32" width="28" height="28" fill="#70839f"/>
    <rect x="32" y="32" width="28" height="28" fill="#dce7f7"/>
  </svg>;
}