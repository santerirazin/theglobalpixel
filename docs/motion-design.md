# Motion and chart design

## Implemented

- Shared timing and easing tokens, focus styles, button feedback, card elevation, menu and page fades, viewport reveals and reduced-motion handling.
- An illustrated iPhone 17 Pro preview with an aluminum-style frame, Dynamic Island, side buttons, glass highlights and spring-based pointer tilt. The homepage story uses native sticky positioning and scrolling to switch among map, selection, color, marketplace, history and collection screens.
- Responsive story layout, step controls and a reading progress indicator. Touch devices do not receive pointer tilt.
- Shared SVG plots for recorded prices, purchases and account history. Monotone cubic curves preserve the data points, with solid grid lines, a crosshair, keyboard navigation and timestamp tooltips. Dataset changes crossfade the lines.
- Map toolbar zoom and navigation animation, selected-pixel outlines and confirmation after successful color saves. Direct drag and wheel input remain immediate for accurate selection.
- Marketplace preview tilt and card hover feedback. Empty and unavailable data states remain visible without invented market values.

## Decisions and limits

Native CSS, IntersectionObserver, requestAnimationFrame and the Web Animations API keep the implementation small. No additional motion library or scroll interception was added. Decorative effects are disabled or shortened when reduced motion is requested. Continuous parallax, animated financial numbers and heavy 3D assets were omitted to keep controls readable and scrolling responsive.

The phone is a custom illustration based on Apple's published dimensions. Its screens are coordinated interface previews, not live embedded app screens. Market figures and listings appear only when supplied by the existing data service.

## Verification

- Production build, ESLint and TypeScript checks.
- Edge desktop and 390px viewport checks using a temporary local visual fixture. Verified sticky story switching, chart curves, solid vertical grids, tooltip display, light-theme chart color, no horizontal overflow in the fixture, and simulated pointer tilt and return.
- Homepage scrolling and story controls were also checked in Edge.

Physical iPhone Safari performance, GPU usage and live database transactions were not measured in this environment. The temporary fixture was removed after testing.

## References

- https://www.apple.com/iphone-17-pro/specs/
- https://motion.dev/docs/react
- https://gsap.com/docs/v3/Plugins/ScrollTrigger/
- https://lenis.dev/
