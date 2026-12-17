export const policies = {
  "terms-of-service": { title: "Terms of Service", summary: "How the demo platform may be used.", sections: [
    ["Platform status", "The Global Pixel is a pixel investment and resale marketplace: users acquire digital pixels in the hope that they may later resell them at a higher price. It is experimental; current trades use test credits only, with no real-money deposits, withdrawals, or payment processing."],
    ["Accounts and conduct", "Keep account credentials private and provide a username that does not impersonate another person. Use only the actions available to your signed-in account. Do not attempt to bypass access controls or disrupt the service."],
    ["Digital items", "Pixels are digital assets recorded in the platform database for potential resale. The product is about acquiring and trading pixels as speculative digital items, not making pictures. Pixels are not physical property, land, company shares, or guaranteed financial value."],
    ["Availability", "The service and data may change as the product is developed. No service uptime or future feature is promised by this product information page."],
  ] },
  "privacy-policy": { title: "Privacy Policy", summary: "A plain-language description of data used by the current prototype.", sections: [
    ["Account information", "Supabase Auth handles account email and sign-in credentials. The app stores a public username and optional avatar URL in the profile database. Passwords are not stored by the website application."],
    ["Marketplace records", "Pixel ownership, listings, demo-wallet movements, and completed demo trades are stored to operate the marketplace. Public market records may remain in pseudonymous form after an account is deleted so that transaction history remains consistent."],
    ["Browser storage", "Supabase Auth stores session tokens in browser storage according to the Remember me choice. Theme and small interface preferences are stored locally on the device."],
    ["Service providers", "The site is hosted on GitHub Pages and account and market data are hosted by Supabase. Review those providers' privacy information before creating an account."],
  ] },
  "cookie-policy": { title: "Cookie Policy", summary: "Browser storage used to keep the app working.", sections: [
    ["Authentication storage", "Supabase Auth stores session tokens in local storage when Remember me is enabled, or in session storage when it is disabled. The website does not store passwords in browser storage."],
    ["Preferences", "The app uses local storage for theme and interface preferences. It does not currently use advertising cookies or third-party advertising trackers."],
    ["Manage storage", "You can clear browser storage in your browser settings. Clearing authentication storage signs you out on that device."],
  ] },
  "marketplace-rules": { title: "Marketplace Rules", summary: "Rules for listings and demo-credit trades.", sections: [
    ["Demo credits only", "The marketplace currently processes test credits. Credits have no cash value and cannot be deposited, withdrawn, or exchanged for money."],
    ["Listings", "Only the current owner can list a pixel. Pixels may be offered individually or as an adjacent rectangular bundle at one total asking price. An active offer is speculative and may never sell; the site is for pixel investment and resale, not image creation. A seller can cancel an active offer until purchase."],
    ["Purchases", "The database checks ownership, listing status, and demo balance when it processes a trade. A completed sale updates ownership and transaction history together."],
    ["No fabricated activity", "Market statistics are derived from recorded database trades. Asking prices are not described as completed sales."],
  ] },
  "pixel-ownership-rules": { title: "Pixel Ownership Rules", summary: "What the platform records when a pixel changes hands.", sections: [
    ["Unique coordinate", "Each pixel ID is permanently tied to one coordinate in the 1000 by 1000 map. The map locates investment items; arranging pixels to create pictures is not the platform purpose."],
    ["Recorded account", "The database identifies the current account associated with a pixel. Ownership records describe a digital item within this service and do not establish ownership of physical property or intellectual property outside the platform."],
    ["Color", "A current owner may save a custom color for a pixel. The saved color is public and shared across visitors. Color changes do not alter the pixel's ID or coordinates."],
    ["Transfers", "A completed marketplace purchase changes the recorded owner and adds an entry to the ownership history."],
  ] },
  "trading-and-transaction-fees": { title: "Trading and Transaction Fees", summary: "How demo purchases and the secondary sale fee are shown.", sections: [
    ["Initial purchases", "Open pixels use the demo price configured by the project administrator. The initial prototype default is $1.00 in test credits per pixel; this is not a real-money price."],
    ["Secondary sales", "The database deducts a 3% marketplace fee from a successfully completed secondary sale. The fee is rounded to the nearest cent. The seller receives the sale amount minus this fee in demo credits."],
    ["Recorded amounts", "Prices and balances use integer cents. A listing is an asking price. A trade price is recorded only after the database completes the transaction."],
  ] },
  "refund-and-cancellation-policy": { title: "Refund and Cancellation", summary: "How cancellations work in the demo marketplace.", sections: [
    ["No real payments", "The prototype does not accept real-money payments. Demo credits cannot be refunded as cash."],
    ["Listings", "A seller can cancel an active listing. A completed sale is final in the demo database and cannot be cancelled by changing the original listing."],
    ["Mistakes", "If a demo transaction appears incorrect, stop using the affected account and contact the project maintainer through the repository. No support response time is promised."],
  ] },
  "risk-disclosure": { title: "Risk Disclosure", summary: "Important limits of digital pixel ownership and demo markets.", sections: [
    ["No investment promise", "A pixel is a digital coordinate in this platform. It is not a security, share, land title, or claim on physical property. No profit, appreciation, liquidity, or resale is promised."],
    ["Asking prices and sales", "A pixel may be acquired in expectation of future resale, but an asking price may never result in a sale. A past completed demo sale does not predict future prices or establish realizable value. No buyer, appreciation, or profit is guaranteed."],
    ["Experimental service", "The product is under development. The interface and data may change. Do not rely on demo credits or pixel records as having real-world monetary value."],
  ] },
} as const;

export type PolicySlug = keyof typeof policies;
