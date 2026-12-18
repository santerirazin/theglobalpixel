import Link from "next/link";

export const metadata = { title: "Contact — The Global Pixel" };

export default function ContactPage() {
  return <main className="product-contact product-container"><span className="product-eyebrow">SUPPORT</span><h1>Contact</h1>
    <p>For project feedback or a problem with the website, open an issue in the project repository.</p>
    <a className="product-primary" href="https://github.com/santerirazin/theglobalpixel/issues" target="_blank" rel="noreferrer">Project issues ↗</a>
    <p>For help using the marketplace, visit <Link href="/help">Help</Link>.</p></main>;
}
