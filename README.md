# cardwall.page

cardwall.page is a public wall of 10,000 numbered cards. Visitors can choose an available card, upload an image, add optional information, and publish it for everyone to see.

The site is a static Next.js export hosted on GitHub Pages at <https://santerirazin.github.io/theglobalpixel/>. GitHub repository and deployment path remain `santerirazin/theglobalpixel` while the public product name is cardwall.page.

## Card flow

- Every place on the wall has a permanent number from 1 to 10,000.
- A card requires an image and can include a name, country, additional information, and up to 20 links.
- The prototype displays a simulated $5.00 purchase and a simulated $1.00 edit fee. No real payment is processed.
- After a successful purchase, the buyer receives a six-digit editing code. The code is required to edit that card.
- Published card details are public. Keep personal or private information out of card fields.

## Run locally

Install Node.js 22 or newer and npm. From the project folder run:

```powershell
npm.cmd install
npm.cmd run dev
```

Open the local address printed by Next.js.

## Publish on GitHub Pages

Pushes to the `main` branch run the GitHub Pages workflow. The site uses the `/theglobalpixel` base path because that is the current repository and Pages URL.

Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` as GitHub Actions variables to enable shared card storage. Apply the Supabase migrations in order before enabling shared purchases and edits. Never add a Supabase service-role key to the browser or a public Actions variable.

## Guides

- About explains the card wall, publishing, editing codes, images, and demo fees.
- FAQ answers common questions about card numbers, public information, purchase flow, and editing.
