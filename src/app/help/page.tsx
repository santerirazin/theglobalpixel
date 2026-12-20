import Link from "next/link";
import BrandMark from "@/components/cards/BrandMark";
import styles from "../guides.module.css";

export const metadata = { title: "FAQ — cardwall.page", description: "Answers about cardwall.page cards, purchases, images, editing codes, and public card details." };

const groups = [
  { title: "Using the wall", items: [
    ["How many cards are on the wall?", "The wall has 10,000 permanent card numbers. Each number can hold one published card."],
    ["How do I find a card?", "Select a place on the wall or enter its number in the search field at the top. The search accepts a number from 1 to 10,000 and moves the wall to that card."],
    ["What does an available card mean?", "It is a number that has not been purchased yet and can be selected for a new card."],
  ]},
  { title: "Images and card details", items: [
    ["What can I add to a card?", "A main image is required. You can also add a name, country, additional information, and links. The description supports up to 1,000 characters, and a card can have up to 20 links."],
    ["Will the whole image be visible?", "The editor resizes images to fit the card frame while preserving the complete image. Images with a different shape from the card may have empty space around them."],
    ["Can I change the country flag?", "Yes. Open Edit card, choose a country, and confirm the edit. The selected flag is shown publicly with the saved card."],
    ["Who can see my card information?", "Card images, names, flags, descriptions, and links are public and visible to all visitors. Do not add private contact or account information."],
  ]},
  { title: "Purchasing", items: [
    ["How much does a card cost?", "The prototype displays a $5.00 card price. The purchase flow is simulated. No real money is charged."],
    ["Can two people purchase the same number?", "A card number can only be published once. If someone completes the purchase first, another attempt for that number will fail and no editing code will be issued for the failed attempt."],
    ["When do I receive the editing code?", "After the purchase is successfully saved, the confirmation panel shows a six-digit code for that card. Copy it or write it down before closing the panel."],
    ["What if I close the code screen without saving the code?", "The code is shown in the successful purchase confirmation and is not included in public card information. Keep a copy before closing the panel. If it is lost, the current prototype does not provide a code recovery screen."],
    ["Does the $5.00 charge my payment card?", "No. Payments are simulated, and no payment provider is connected. Do not enter payment details."],
  ]},
  { title: "Editing and ownership codes", items: [
    ["How do I edit my card?", "Open the published card, choose Edit card, and enter its six-digit editing code. After the code is verified, update the image or details and confirm the simulated $1.00 edit fee to publish the changes."],
    ["Does the code work for every card?", "No. The code is tied to one card number. A code for one card cannot authorize editing another card."],
    ["What should I do with the code?", "Keep it private and store it somewhere safe. Anyone who has the code can edit that card. Do not put it in the card's public text or share it in a screenshot."],
    ["What happens after several incorrect codes?", "Repeated failed attempts temporarily lock verification for that card. Wait 15 minutes and check the code before trying again."],
    ["Is an edit charged when I cancel?", "No. Canceling before confirmation does not save an edit or create a demo fee. Saving without changing any fields is also blocked."],
    ["How much does an edit cost?", "The prototype displays a $1.00 simulated fee for a confirmed edit. No real money is charged."],
  ]},
  { title: "Privacy and technical help", items: [
    ["Are editing codes public?", "No. Codes are not part of public card data. The site stores a secure hash for verification, and the code is shown to the buyer after a successful purchase."],
    ["Why don't I see a recent change?", "The page refreshes its shared card data periodically. Reload the page to request the latest saved version. If the change still does not appear, check the error message and try opening the card again."],
    ["What does the demo payment label mean?", "It means the interface is showing a prototype transaction amount. No real payment has taken place and no receipt for a real charge is created."],
    ["Where can I ask for help?", "Use the project repository's issue tracker to report a problem. Include the card number and a description of what happened, but never include an editing code, password, or other secret."],
  ]},
];

export default function HelpPage() {
  return <main className={styles.page}>
    <header className={styles.header}>
      <Link className={styles.brand} href="/"><BrandMark className={styles.brandIcon}/>cardwall.page</Link>
      <nav className={styles.nav} aria-label="Main navigation"><Link href="/">Card wall</Link><Link href="/about/">About</Link></nav>
    </header>
    <article className={styles.content}>
      <div className={styles.eyebrow}>FAQ</div>
      <h1 className={styles.title}>Questions about<br/><span>the card wall.</span></h1>
      <p className={styles.lede}>Answers about choosing a number, publishing a card, keeping its editing code, and making public changes. cardwall.page is a demo. No real payments are processed.</p>
      <div className={styles.glass}><p className={styles.lede}>Need the full overview? Read <Link href="/about/">About cardwall.page</Link>.</p></div>
      {groups.map(group=><section className={styles.faqGroup} key={group.title}><h2>{group.title}</h2>
        {group.items.map(([question,answer])=><details className={styles.faqItem} key={question}><summary>{question}</summary><p>{answer}</p></details>)}
      </section>)}
      <footer className={styles.footer}><Link className={styles.footerBrand} href="/"><BrandMark className={styles.footerIcon}/>cardwall.page</Link><nav aria-label="Footer navigation"><Link href="/">Card wall</Link><Link href="/about/">About</Link></nav></footer>
    </article>
  </main>;
}
