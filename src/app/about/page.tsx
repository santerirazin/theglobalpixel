import Link from "next/link";
import BrandMark from "@/components/cards/BrandMark";
import styles from "../guides.module.css";

export const metadata = { title: "About — cardwall.page", description: "How cardwall.page works, what a card contains, and how purchases and edits are published." };

export default function AboutPage() {
  return <main className={styles.page}>
    <header className={styles.header}>
      <Link className={styles.brand} href="/"><BrandMark className={styles.brandIcon}/>cardwall.page</Link>
      <nav className={styles.nav} aria-label="Main navigation"><Link href="/">Card wall</Link><Link href="/help/">FAQ</Link></nav>
    </header>
    <article className={styles.content}>
      <div className={styles.eyebrow}>About cardwall.page</div>
      <h1 className={styles.title}>A place for your card<br/><span>on one shared wall.</span></h1>
      <p className={styles.lede}>cardwall.page is a public wall of 10,000 numbered cards. Choose an available place, make a card with your image and details, and publish it for everyone to see. Cardwall.page is a prototype. Purchases and edit fees are simulated, and no real money is collected.</p>

      <div className={`${styles.glass} ${styles.stat}`}><strong>10,000 cards</strong><span>One permanent number for every place on the wall.</span></div>

      <section className={styles.section}><h2>How the wall works</h2>
        <p>Every place has a permanent card number from 1 to 10,000. Available cards can be selected from the wall or found with the card-number search. A purchased card stays at its number, so visitors can return to it later.</p>
        <p>The wall shows published cards and their current details. Visitors can open a card to view its image, name, country flag, additional information, and links. Anything entered in a card is public, so only publish information you are comfortable sharing with everyone.</p>
      </section>

      <section className={styles.section}><h2>Make a card</h2>
        <p>Choose an available number and add a main image. The editor keeps the complete image visible inside the card frame. You can also add a card name, country, a short description, and up to 20 links. The country flag appears with the card when a country is selected.</p>
        <ol className={styles.steps}>
          <li>Select an available card number on the wall.</li>
          <li>Upload the main image and add any optional details.</li>
          <li>Review the card and confirm the simulated $5.00 purchase.</li>
          <li>Save the six-digit editing code shown after the purchase succeeds.</li>
        </ol>
      </section>

      <section className={styles.section}><h2>Edit a published card</h2>
        <p>Each newly purchased card receives a six-digit editing code. To change the image or card details, open the card, choose Edit card, and enter its code. The code only authorizes edits to its matching card. Keep it private because anyone with the code can edit that card.</p>
        <p>Changes are published to the shared wall after you confirm the simulated $1.00 edit fee. Visitors see the saved image, flag, and details from the public card record. No edit fee is charged when you cancel or leave the card unchanged.</p>
      </section>

      <section className={styles.section}><h2>Demo purchases and fees</h2>
        <p>The displayed card price is $5.00 and the displayed edit fee is $1.00. These are demo amounts for the prototype flow only. No payment provider is connected, no real card is charged, and the site does not promise that a card has cash value.</p>
        <div className={styles.callout}>A confirmed demo transaction is not a real payment receipt. Do not enter payment details or treat demo prices as a financial offer.</div>
      </section>

      <section className={styles.section}><h2>Images and public information</h2>
        <p>Uploaded images are resized for the wall while preserving their full contents. A card&apos;s name, selected country, additional information, image, and links can be viewed by visitors. Avoid putting private details in any public card field.</p>
        <p>Six-digit editing codes are used to verify a card edit. Do not include an editing code in the card description, links, or public screenshots. If someone else learns the code, they can make changes to that card.</p>
      </section>

      <section className={styles.section}><h2>What cardwall.page is for</h2>
        <p>This project is a shared display for numbered cards and their public information. It is not a marketplace for investments, land, or physical goods. It does not guarantee availability, permanence beyond the service, a financial return, or any particular result from publishing a card.</p>
        <p>For steps and answers to common questions, visit the <Link href="/help/">FAQ</Link> or return to the <Link href="/">card wall</Link>.</p>
      </section>

      <footer className={styles.footer}><Link className={styles.footerBrand} href="/"><BrandMark className={styles.footerIcon}/>cardwall.page</Link><nav aria-label="Footer navigation"><Link href="/">Card wall</Link><Link href="/help/">FAQ</Link></nav></footer>
    </article>
  </main>;
}
