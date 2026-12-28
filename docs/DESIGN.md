# TrustAudit Design System (Axis Security Console Edition)

## Visual Direction
Clean, high-trust enterprise security console inspired by the Axis Security Management Console: a pure white workspace paired with a deep oceanic-teal primary icon rail, mint-emerald active highlights, a collapsible white module sidebar, pill search filters, and ultra-clean horizontal-rule data tables.

## Color Palette
- **Workspace Canvas:** `#FFFFFF` (pure crisp white)
- **Subtle Surface / Pill Filter:** `#F4F7F8` / `#F2F5F6`
- **Hairline Borders:** `#E5EBEE` / `#DCE4E8`
- **Primary Ink:** `#1E2D34`
- **Muted Text:** `#586A73`
- **Deep Teal Rail & Primary CTA:** `#033B40` (hover `#06535A`, text `#FFFFFF`, contrast 12.8:1)
- **Signature Mint Emerald Accent:** `#19C897` (paired strictly with dark teal `#033B40` text, contrast 6.19:1; also used on active left rail tab and bottom console strip)
- **Mint-Tint Secondary Button / Active Pill:** `#E5F8F2` with `#033B40` text and `#7BDCC0` border
- **Severity & Integrity Status Badges (WCAG AA >= 6.3:1):**
  - Low / Valid: `#DCFCE7` fill, `#14532D` ink, `#22A06B` border
  - Medium / Pending: `#FEF9C3` fill, `#713F12` ink, `#CA8A04` border
  - High: `#FFEDD5` fill, `#9A3412` ink, `#EA580C` border
  - Critical / Tampered: `#FEE2E2` fill, `#991B1B` ink, `#DC2626` border

## Shell Layout
- **Desktop (`>= 1024px`):**
  1. Single unified collapsible Deep-Teal Sidebar (`#033B40`, `220px` expanded / `76px` collapsed via circular `<`/`>` border toggle) containing all navigation items (`Dasbor`, `Audit Log`, `Catat Baru`, `Verifikasi`, `Laporan`) and bottom Admin `Smart Contract` settings, with active `#19C897` mint highlight. Zero navigation duplication.
  2. Crisp `56px` Top Utility Bar containing only the current page title, MetaMask wallet/network pill, and user profile + role badge + logout.
  3. Pure white workspace with `6px` `#19C897` mint accent strip along the bottom edge.
- **Mobile & Tablet (`< 1024px`):** Collapses to a crisp `56px` header with a deep-teal `Menu` slide-over drawer.

## Typography
- **Headings:** `Inter Tight` (semibold, tight tracking `-0.025em`)
- **Body & UI:** `IBM Plex Sans` (`tabular-nums lining-nums`)
- **Hashes, Addresses & Timestamps:** `IBM Plex Mono`
