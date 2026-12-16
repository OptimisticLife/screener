# UI Spacing & Mobile Layout Ideology

## 1. Spacing Scale & Hierarchy
- **4px (`gap-1`)**: Micro spacing (icon + label, inline pills).
- **8px (`gap-2`)**: Compact spacing between closely related tokens.
- **12px (`gap-3`)**: Internal component spacing (row items, header title + badge).
- **16px (`gap-4`)**: Standard grid and flex gaps.
- **20–24px (`p-5` / `p-6`)**: Card padding; generous breathing room around content.
- **32px (`space-y-8`)**: Section spacing across views.
- **Numbers & typography**: Use tabular figures (`ds-num`), light/regular weights (`< 500`), and concise labels over verbose paragraphs.

## 2. Card Headers
- Anchor header titles and right-hand status badges cleanly using `flex items-start justify-between gap-3`.
- Give the title/subtitle container `min-w-0 flex-1` and the status badge `shrink-0` so badges stay anchored top-right on narrow mobile screens (`360px–427px`) instead of wrapping awkwardly underneath.

## 3. Mobile-First Lists & Tables (`< sm`)
- **No horizontal congestion**: Never squeeze 4–5 table columns or multiple badges + metrics onto one narrow mobile row.
- **2-line mobile rows (`sm:hidden`)**:
  - Give rows `py-3.5` vertical padding and `mt-2.5` between lines.
  - Line 1: Primary identity (logo, symbol/name or date) on the left; primary price/score/action on the right.
  - Line 2: Status badge on the left; upside/outcome metric on the right (`justify-between gap-3`), aligned cleanly with text or indented past the avatar (`pl-[44px]`).
- **Desktop (`sm+`)**: Render full horizontal rows or multi-column tables (`hidden sm:block` / `hidden sm:flex`).
- **Progressive disclosure**: Omit secondary metrics (e.g. `1:X R:R` ratios) from mobile summary lists when full trade setup details are available in the detail screen or expandable drawer.

## 4. Responsive Metric Grids
- On mobile (`< sm`), use `grid-cols-2 gap-x-4 gap-y-5` for metric blocks so numbers never feel cramped, expanding to `sm:grid-cols-3` or `sm:grid-cols-4` on larger screens.

## 5. Missing / Empty Data Formatting
- Never display the raw word `"Unavailable"` in metric cells or empty states.
- Use `—` (em-dash) for missing numeric/metric values, and warm, clear phrasing (e.g., `"Not yet reported for this symbol"` or `"Awaiting sync"`) for empty sections.

