Perform a thorough quality assurance and usability audit of the entire existing The Global Pixel (TGP) project.
The primary objective is to ensure that the website works reliably, looks professional, and is genuinely comfortable to use on mobile devices, especially smartphones.
Mobile usability is the highest priority. Do not simply make the desktop layout smaller. Evaluate the actual mobile experience and improve it wherever necessary.
This is a full project audit, not just a visual review of the homepage.
Before making changes, carefully inspect the current checked-out codebase.
The current repository state is the only source of truth. Do not assume that previous implementations, components, styles, or fixes still exist.
Inspect:
- All pages and routes.
- All shared components.
- Navigation and menus.
- Marketplace and its BUY/SELL flows.
- Pixel map and pixel selection.
- Pixel editor and color customization.
- User accounts and authentication.
- User dashboard and portfolio.
- Wallet-related interfaces.
- Active listings and recent sales.
- Forms, dialogs, modals, dropdowns, and tooltips.
- Charts and market data interfaces.
- Backend services and API routes.
- Database interactions.
- Responsive styles and breakpoints.
- Loading, empty, success, and error states.
Identify existing problems before changing code.
Do not redesign unrelated functionality unnecessarily. Preserve the existing TGP visual identity and business logic.
Test the entire website at realistic mobile viewport sizes.
At minimum, test:
- 320px width.
- 360px width.
- 375px width.
- 390px width.
- 414px width.
- 430px width.
Also test tablets and desktop layouts.
Check every page for:
- Horizontal scrolling that should not exist.
- Elements extending beyond the viewport.
- Overlapping text, buttons, cards, and images.
- Incorrect container widths.
- Excessive empty space.
- Content that becomes too compressed.
- Inconsistent spacing.
- Broken alignment.
- Unreadable text.
- Fixed elements covering important content.
- Layout shifts while loading.
- Components that do not resize correctly.
Fix all confirmed issues.
No important content or functionality should disappear on mobile simply because the screen is smaller.
Evaluate the navigation specifically for smartphone users.
Check:
- Whether the mobile navigation is intuitive.
- Whether menus open and close correctly.
- Whether dropdowns fit within the screen.
- Whether all important destinations are accessible.
- Whether navigation controls are easy to tap.
- Whether menus can be closed without confusion.
- Whether navigation remains usable on long pages.
- Whether the current page or section is clearly identifiable.
Improve the mobile navigation if the existing implementation is inconvenient.
Do not introduce unnecessary navigation complexity.
Check every interactive element.
Important requirements:
- Buttons must be large enough for comfortable tapping.
- Aim for approximately 44–48px minimum touch targets where practical.
- Provide sufficient spacing between adjacent controls.
- Avoid tiny icons as the only way to perform important actions.
- Make selected, disabled, loading, and pressed states visually clear.
- Prevent accidental double submissions.
- Ensure touch interactions work without hover.
- Make important actions easy to reach with one hand where practical.
Do not rely on hover effects for functionality.
Inspect all mobile typography.
Check:
- Font sizes.
- Line heights.
- Text contrast.
- Heading wrapping.
- Button labels.
- Form labels.
- Numeric values.
- Price displays.
- Tables.
- Small secondary text.
Text should be readable without requiring users to zoom in.
Long IDs, prices, addresses, and numeric values must not break layouts.
Do not solve mobile typography problems by shrinking all text excessively.
Inspect all cards, listings, wallet information, recent sales, statistics, and other data-heavy components.
Make sure:
- Important information remains visible.
- Cards do not become excessively tall or cramped.
- Text does not overlap.
- Prices and IDs remain readable.
- Tables have a practical mobile presentation.
- Horizontal scrolling is used only when genuinely appropriate.
- Important actions remain accessible.
If a desktop table is unsuitable for mobile, consider a well-structured mobile card layout while preserving all information and functionality.
Do not remove important data just to make the page fit.
Pay special attention to the Marketplace because it contains important buying and selling interactions.
Verify the following structure on mobile:
1. BUY TGP and SELL TGP buttons.
2. YOUR DEMO WALLET.
3. ACTIVE LISTINGS.
4. RECENT SALES.
All four areas must remain easy to use on small screens.
Check:
- Whether the two main buttons fit comfortably.
- Whether they are easy to distinguish and tap.
- Whether the three sections have appropriate spacing.
- Whether listing cards are readable.
- Whether prices and Pixel IDs are displayed correctly.
- Whether the active listings section is easy to navigate.
- Whether recent sales remain understandable.
- Whether wallet information is displayed without clipping.
Test all three options:
- CHOOSE ON MAP.
- ENTER PIXEL ID.
- VIEW ACTIVE LISTINGS.
On mobile:
- The modal must fit the viewport.
- Content must not be clipped.
- Buttons must be easy to tap.
- Inputs must remain visible when the keyboard opens.
- The modal must scroll internally when necessary.
- The user must be able to close it easily.
- The keyboard must not cover the active input or submit button.
Test every step:
1. Choose a pixel.
2. Confirm pixel selection.
3. Enter selling price.
4. Submit listing.
5. View success confirmation.
Check that:
- The user's pixel collection is easy to browse.
- Pixel IDs are readable.
- Confirmation details fit on mobile.
- Price entry works with the mobile keyboard.
- Currency information is clearly visible.
- Validation errors are easy to understand.
- Back navigation preserves entered information.
- The submit button remains accessible.
- Loading and success states display correctly.
Test the entire flow using touch interactions, not just desktop emulation.
The pixel map is a critical part of TGP.
Test it on smartphones and tablets.
Check:
- Touch-based zooming.
- Pinch-to-zoom.
- Panning with one finger.
- Pixel selection.
- Selected pixel highlighting.
- Pixel ID lookup.
- Map centering.
- Map resizing.
- Canvas rendering.
- Device pixel ratio handling.
- Touch gesture conflicts with page scrolling.
- Selection accuracy at different zoom levels.
- Performance on lower-powered mobile devices.
The map must not become unusable on small screens.
Verify that users can comfortably select individual pixels without accidentally selecting neighboring pixels.
Inspect the pixel editor and color customization interface:
- Controls must fit the mobile viewport.
- Color selection must work with touch.
- Inputs must be usable.
- Save and cancel actions must be clear.
- Changes must not be lost unexpectedly.
Preserve the existing map and editor functionality.
Inspect all existing charts and market data components.
Check:
- Responsive chart sizing.
- Axis labels.
- Price labels.
- Tooltips.
- Crosshair behavior.
- Timeframe controls.
- Zoom and pan interactions.
- Fullscreen mode.
- Touch interaction.
- Indicator controls.
- Volume charts.
- Loading and empty states.
On mobile, prioritize readability and useful interactions.
Avoid overcrowded chart controls.
Where necessary, reorganize controls into compact toolbars, scrollable control groups, or accessible menus.
Do not remove existing chart functionality.
Check that:
- Charts use actual available transaction data.
- Asking prices are not presented as completed sales.
- Missing data is not displayed as zero activity.
- Empty datasets produce proper empty states.
- Prices, volumes, and timestamps are handled consistently.
- No fake transactions or fabricated market history are introduced.
Perform a comprehensive technical audit across the entire application.
Check for:
- Runtime errors.
- Console errors and warnings.
- Failed network requests.
- Broken API calls.
- Incorrect HTTP status handling.
- Unhandled exceptions.
- Unhandled promise rejections.
- React rendering problems.
- Hydration errors.
- Incorrect state management.
- Memory leaks.
- Missing cleanup functions.
- Race conditions.
- Duplicate submissions.
- Incorrect loading states.
- Broken navigation.
- Invalid route handling.
- Authentication problems.
- Authorization problems.
- Database errors.
- Incorrect data validation.
- Missing error boundaries.
- Broken form submissions.
- Incorrect empty states.
Inspect the browser console and network activity during actual user flows.
Fix confirmed problems rather than merely documenting them.
Do not hide errors by suppressing warnings or adding broad catch blocks without proper error handling.
Test every form on mobile.
Pay attention to:
- Email fields.
- Password fields.
- Numeric inputs.
- Pixel ID inputs.
- Price inputs.
- Search fields.
- Registration and login forms.
- Profile editing.
- Any other existing forms.
Verify:
- Correct input types.
- Appropriate mobile keyboard types.
- Input focus behavior.
- Validation messages.
- Required field handling.
- Error recovery.
- Submit behavior.
- Autofill compatibility where appropriate.
- Keyboard visibility.
- Scrolling when the keyboard opens.
Use appropriate input modes and autocomplete attributes where supported.
Avoid layouts where the mobile keyboard hides the field being edited or the primary action button.
Test the website on realistic mobile conditions.
Inspect:
- Initial page load.
- Route transitions.
- Large images.
- Canvas rendering.
- Chart rendering.
- Large lists.
- Marketplace data loading.
- Repeated API requests.
- Unnecessary React re-renders.
- Memory usage.
- Scroll performance.
- Animation performance.
Optimize confirmed bottlenecks.
Pay special attention to the pixel map, charts, and data-heavy Marketplace sections.
Avoid introducing unnecessary dependencies.
Use lazy loading, pagination, virtualization, caching, or incremental rendering where appropriate.
Do not sacrifice correctness or functionality for superficial performance improvements.
Check the website for practical accessibility problems.
Verify:
- Keyboard navigation.
- Visible focus states.
- Semantic buttons and links.
- Accessible form labels.
- Modal focus management.
- Escape key behavior.
- Screen reader labels for important icon-only controls.
- Sufficient contrast.
- Reduced-motion preferences.
- Appropriate error announcements.
- Logical tab order.
Ensure that important actions are accessible without relying exclusively on color, hover, or visual position.
Review all pages for consistency with the existing TGP design system.
Check:
- Colors.
- Typography.
- Spacing.
- Borders.
- Corner radii.
- Shadows.
- Button styles.
- Form styles.
- Modal styles.
- Card styles.
- Icon sizes.
- Loading indicators.
- Empty states.
- Error states.
The website should feel like one coherent, professional digital asset marketplace.
Preserve the current visual identity.
Do not introduce an unrelated redesign or radically change the established style.
Avoid excessive animations, unnecessary gradients, decorative clutter, and game-like elements.
Animations must remain smooth and should respect prefers-reduced-motion.
Test the website in the available browsers and environments.
Prioritize:
- Safari on iPhone.
- Chrome on Android.
- Chrome on desktop.
- Safari on desktop where available.
Pay attention to mobile Safari-specific issues:
- Viewport height behavior.
- Fixed and sticky positioning.
- Modal scrolling.
- Input focus and keyboard behavior.
- Safe-area insets.
- Touch gestures.
- Canvas sizing.
- Browser navigation.
Use safe-area insets where appropriate.
Test both portrait and landscape orientations.
Do not assume that a responsive layout working in desktop browser emulation automatically works correctly on a real smartphone.
If physical device testing is unavailable, perform the strongest available browser-based testing and clearly document that limitation.
Run the project's existing:
- Unit tests.
- Integration tests.
- End-to-end tests.
- TypeScript checks.
- Lint checks.
- Production build.
Add or improve tests for important bugs discovered during the audit.
Test important user journeys from beginning to end:
1. Registration and login.
2. Marketplace navigation.
3. BUY TGP flow.
4. SELL TGP flow.
5. Pixel selection on the map.
6. Pixel ID lookup.
7. Pixel editing.
8. Listing creation.
9. Viewing active listings.
10. Viewing recent sales.
11. Relevant account and wallet interactions.
Run these flows at mobile viewport sizes as well as desktop sizes.
Fix all regressions introduced by your changes.
This task is not only an audit report. You must actually fix the problems you find.
Follow this sequence:
1. Inspect the existing project.
2. Identify and categorize issues.
3. Prioritize mobile usability and critical functional errors.
4. Implement fixes.
5. Test the affected areas.
6. Run the full available test suite.
7. Recheck the mobile layouts after changes.
8. Verify that unrelated functionality still works.
Important restrictions:
- Do not rewrite the entire application.
- Do not replace working components without a good reason.
- Do not remove existing features.
- Do not introduce fake data.
- Do not make unnecessary database changes.
- Do not weaken authentication or authorization.
- Do not disable existing validation.
- Do not hide errors instead of fixing them.
- Do not change unrelated business logic.
- Do not claim that something has been tested if it has not.
If a problem cannot be safely fixed without changing business logic or database behavior, explain the issue rather than making an unsafe assumption.
After completing the audit and fixes, provide a concise but detailed report containing:
List the actual problems discovered, grouped by:
- Mobile UI/UX.
- Desktop UI/UX.
- Functional errors.
- Backend and data integrity.
- Performance.
- Accessibility.
- Browser compatibility.
Explain exactly what was changed and which files or components were affected.
List the viewport sizes and device/browser environments actually tested.
Clearly distinguish physical-device testing from browser emulation.
Report the actual results of:
- Build.
- TypeScript.
- Lint.
- Unit tests.
- Integration tests.
- End-to-end tests.
Do not mark unexecuted tests as passed.
List any issues that could not be fixed or verified, explain why, and identify their impact.
Give an honest assessment of whether the website is ready for comfortable smartphone use and what still needs attention.
The most important requirement is that TGP must be genuinely comfortable and reliable to use on a smartphone.
A user should be able to navigate the site, browse the Marketplace, buy pixels, sell pixels, select pixels on the map, edit pixels, view charts, and manage their account without struggling with tiny buttons, broken layouts, hidden controls, awkward modals, or confusing interactions.
Do not treat mobile support as a secondary cosmetic task.
Prioritize real usability, functional correctness, data integrity, and a polished professional experience across the entire website.