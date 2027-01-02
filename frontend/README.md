# SpendFlow v2

React + Vite + motion + lucide-react.

## Run (needs Node.js LTS from nodejs.org)
    npm install
    npm run dev        # open the printed http://localhost:5173 link

## Build one file
    npm run build      # creates dist/index.html (double-click to open, no server needed)

Data is saved in your browser (localStorage). Import JSON format: see the Import JSON dialog.
External scripts can call: window.applySpendJson([{ "title":"Lunch","amount":2850,"category":"food","date":"2026-12-21" }])

## GSAP (GreenSock) is installed
    import { gsap, useGSAP } from './gsap.js';

    useGSAP(() => { gsap.from('.card', { y: 40, opacity: 0, stagger: 0.1 }); }, { scope: containerRef });
Plugins registered in src/gsap.js: ScrollTrigger, SplitText, Flip. Docs: https://gsap.com/docs/v3/

## React Bits is installed
241 animated components live in src/react-bits/<Category>/<Name>/ (full list: src/react-bits/README.md).
    import BlurText from './react-bits/TextAnimations/BlurText/BlurText.jsx';
Extra packages installed for them: ogl, three, @react-three/fiber, @react-three/drei, matter-js, vgpu, @use-gesture/react, @hugeicons/react (+ gsap, motion).

## 21st.dev / shadcn components are ready to use
Tailwind v4 + shadcn/ui base are set up (src/tailwind.css, src/lib/utils.js, components.json, "@" = src). Tailwind's global reset is NOT loaded, so SpendFlow's look is unchanged.
Add a component from https://21st.dev : open it, copy its install command (shadcn CLI form: npx shadcn@latest add "<url>") and run it in this folder.
Search from the terminal: npx 21st login   then   npx 21st find "pricing card"
Included example: src/components/ui/button.jsx  ->  import { Button } from '@/components/ui/button';

## Design upgrades (React Bits + GSAP)
React Bits: Aurora glow behind the page, SpotlightCard hover glow on the dashboard cards, Magnet on sidebar action buttons, ShinyText subtitle, GradientText loader wordmark.
GSAP: ScrollTrigger-driven ring fill, line-chart draw and category bars (they play when scrolled into view), cursor-following chart readout (quickTo), aurora scroll parallax, sidebar icon pop-in.

## Bento redesign
Layout inspired by modern pastel dashboards: black pill sidebar, hero banner, bento cards, week calendar, insights and activity feed.
Theme: mint / peach / butter with black accents (light + dark). Illustrations are inline SVG in src/art.jsx (CoinBloom, CoinCoil, Gem) and category icons come from lucide-react.

## SpendFlow v3: expense analytics (no budgets)
Focus: understand where your money goes. No budget / income / savings features.
- Pages: Home (monthly total, month-to-month change, today, daily average, transactions, categories, daily chart, monthly comparison),
  History (search, category + date filters, newest/oldest, edit, delete with undo, grouped by day), Analytics (3/6/12 month trend, category comparison), Settings.
- All figures are calculated from the transaction list in src/lib/analytics.js. Nothing is hardcoded.
- Sample data: 12 months of generated entries flagged `sample: true` (src/data.js). Remove/reset them in Settings. Storage key: spendflow_expenses_v4.
- Backend-ready: replace the localStorage load/save in src/App.jsx with API calls; the data shape is { id, title, category, amount, date: 'YYYY-MM-DD' }.
- AI expense entry (src/services/aiExpense.js): voice (browser SpeechRecognition) or text -> local PREVIEW parser -> review/edit -> confirm.
  Gemini and Telegram are NOT connected. extractWithGemini() is a placeholder. Never put API keys in the frontend; call your backend instead.
- Mobile (<= 720px): fixed bottom navigation (Home | History | Add | Analytics | Settings), safe-area aware, bottom-sheet modals.
