# Derma Solution Wholesale

A React 19, TypeScript, Vite, and Tailwind storefront with a browser-local CMS. The public catalogue uses all 31 supplied WebP pack photos and the supplied Derma Solution brand references.

## Run locally

```powershell
npm install
npm run dev
```

Open the storefront at `/` and the staff sign-in at `/admin/login`. The login screen includes a quick sign-in for each demo role. The demo accounts also accept the password `DermaDemo2027!`.

| Role | Demo account |
| --- | --- |
| Owner | owner@dermasolution.com |
| Catalog Manager | catalog@dermasolution.com |
| Content Editor | editor@dermasolution.com |
| Sales Staff | sales@dermasolution.com |

Use `npm run build` to generate `dist/` and `npm run preview` to check the built application. A static host needs to serve `index.html` for application routes such as `/admin/products`.

## Catalogue and CMS

- The catalogue stores the uploaded photos under `public/media/products` and the packaging transcription in `src/real-products.ts`. Company and pack fields can be blank where the image does not establish them. Generated `DS-` SKUs are internal catalogue references.
- Initial prices, discounts, tax rates, trade credentials, batch information, and stock availability are awaiting confirmation. Use Products and Site settings to publish confirmed values. The quote cart shows pending prices until every requested line has a price.
- The Landing Page CMS supports draft previews and published changes. Published catalogue and content changes sync across same-origin tabs through the browser storage event.
- Role checks run on admin routes and on CMS writes. Authentication, staff accounts, quotes, audit history, and media uploads persist in this browser. Use sample contact information for testing. A public deployment with real wholesale inquiries needs server-side auth, permissions, shared records, and protected storage.
- CMS persistence, session handling, and quote submission live in `src/cms.tsx`. The typed data model, seed configuration, and domain helpers live in `src/domain.ts`.

## Image assets

The 31 original WebP photographs are copied unchanged to `public/media/products/`. The wordmark and favicon are cropped from the supplied brand screenshots and saved in `public/media/brand-lockup.png` and `public/media/brand-icon.png`. The reusable SVG mark is available when the custom wordmark is cleared.

The built-in ImageGen tool generated the illustrative storefront banner at `public/media/wholesale-hero.jpg`. The generator prompt is recorded below. Product listings use the supplied photos.

> Use case: product-mockup. Asset: premium B2B pharmaceutical distribution website hero image, landscape 4:3. Photorealistic beauty editorial still life on a luminous pale cool mint cyclorama #C4EFE4 with gentle daylight, soft angled shadows and strong clear details. Center right composition: a small group of genuinely different clinical skincare packages from a multi-brand wholesale distributor, including matte white and soft sage rectangular pharmacy carton boxes with discrete mineral green accent lines, one white cylindrical pump bottle with muted blue clinical stripe, slim white squeeze tube with muted green cap, and a smaller pale purple medicine carton. All packages unbranded, no words or logos or generic gibberish. Arrange as sculptural tidy composition on two smoothly rounded pale mint stepped platforms. A tiny understated eucalyptus sprig rests at lower-right border. Strong tactile highlights, refined commercial photo. Spacious, minimal, tiny diffused shadow floor, extremely clean healthcare Apple-inspired aesthetic. No humans, all objects fully in frame, no typography in illustration, no medical device screen, no graphics, no watermarks.
