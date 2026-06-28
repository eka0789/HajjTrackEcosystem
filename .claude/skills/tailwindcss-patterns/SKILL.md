---
name: tailwindcss-patterns
description: Load skill ini saat membuat styling, layout, responsive design, atau kustomisasi visual apapun. Berisi pola Tailwind CSS 4.x untuk layout, responsive, spacing, typography, container queries, gradients, dan kapan boleh pakai Tailwind vs shadcn/ui.
---

# Tailwind CSS 4.x Patterns — Standar Styling

## Aturan Utama

**shadcn-first**: Gunakan shadcn/ui component terlebih dahulu untuk komponen standar (Button, Card, Dialog, Table, Alert, Form). Lihat skill `shadcn-patterns` untuk referensi lengkap. Tailwind digunakan untuk **layout, spacing, responsive, dan kustomisasi** di atas shadcn/ui.

## Perbedaan Penting v4 vs v3

### Renamed Utilities (v3 → v4)

| v3 (JANGAN pakai) | v4 (PAKAI ini) |
|--------------------|-----------------|
| `shadow-sm` | `shadow-xs` |
| `shadow` | `shadow-sm` |
| `drop-shadow-sm` | `drop-shadow-xs` |
| `drop-shadow` | `drop-shadow-sm` |
| `blur-sm` | `blur-xs` |
| `blur` | `blur-sm` |
| `rounded-sm` | `rounded-xs` |
| `rounded` | `rounded-sm` |
| `outline-none` (untuk hide) | `outline-hidden` |
| `ring` | `ring-3` (default width berubah dari 3px → 1px) |
| `bg-gradient-to-*` | `bg-linear-to-*` |
| `flex-shrink-*` | `shrink-*` |
| `flex-grow-*` | `grow-*` |
| `overflow-ellipsis` | `text-ellipsis` |
| `decoration-slice` | `box-decoration-slice` |
| `decoration-clone` | `box-decoration-clone` |

### Removed Utilities — Gunakan Opacity Modifier

```html
<!-- ❌ v3 (DIHAPUS di v4) -->
<div class="bg-black bg-opacity-50">...</div>
<div class="text-red-500 text-opacity-75">...</div>
<div class="border-blue-500 border-opacity-50">...</div>

<!-- ✅ v4 — gunakan opacity modifier langsung -->
<div class="bg-black/50">...</div>
<div class="text-red-500/75">...</div>
<div class="border-blue-500/50">...</div>
```

### Default Behavior Changes

```html
<!-- Border: default color berubah dari gray-200 → currentColor -->
<!-- Selalu eksplisit tentukan warna border -->
<div class="border border-base-300">...</div>

<!-- Ring: default width berubah dari 3px → 1px, color dari blue-500 → currentColor -->
<input class="focus:ring-3 focus:ring-primary" />

<!-- Outline: tidak perlu lagi tulis "outline outline-2", cukup width-nya -->
<input class="outline-2" />
```

### Syntax Changes

```html
<!-- Arbitrary values: [] → () untuk CSS variables -->
<!-- ❌ v3 -->
<div class="bg-[--brand-color]"></div>
<!-- ✅ v4 -->
<div class="bg-(--brand-color)"></div>

<!-- Variant stacking: sekarang left-to-right -->
<!-- ❌ v3 -->
<ul class="first:*:pt-0 last:*:pb-0">
<!-- ✅ v4 -->
<ul class="*:first:pt-0 *:last:pb-0">

<!-- Important modifier: pindah ke akhir class -->
<div class="bg-red-500!"></div>

<!-- Transform reset: gunakan property-specific reset -->
<!-- ❌ v3 -->
<button class="scale-150 focus:transform-none"></button>
<!-- ✅ v4 -->
<button class="scale-150 focus:scale-none"></button>
```

## Layout — Flexbox

```html
<!-- Horizontal layout -->
<div class="flex items-center gap-4">
  <img class="size-12 rounded-full" src="avatar.jpg" alt="User" />
  <div>
    <p class="font-semibold">Nama User</p>
    <p class="text-sm text-base-content/60">user@example.com</p>
  </div>
</div>

<!-- Space between -->
<div class="flex items-center justify-between">
  <h2 class="text-xl font-bold">Judul</h2>
  <button class="btn btn-primary btn-sm">Aksi</button>
</div>

<!-- Vertical center -->
<div class="flex flex-col items-center justify-center min-h-screen">
  <div class="card w-96">...</div>
</div>

<!-- Wrap -->
<div class="flex flex-wrap gap-2">
  <span class="badge">Tag 1</span>
  <span class="badge">Tag 2</span>
</div>
```

## Layout — Grid

```html
<!-- 2 kolom -->
<div class="grid grid-cols-2 gap-4">
  <div>...</div>
  <div>...</div>
</div>

<!-- 3 kolom responsive -->
<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
  <div class="card">...</div>
  <div class="card">...</div>
  <div class="card">...</div>
</div>

<!-- Dynamic grid — v4 mendukung nilai apapun langsung -->
<div class="grid grid-cols-15 gap-4">...</div>

<!-- Sidebar layout -->
<div class="grid grid-cols-[250px_1fr] gap-4">
  <aside>Sidebar</aside>
  <main>Content</main>
</div>

<!-- Auto-fill responsive -->
<div class="grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-4">
  <div class="card">...</div>
</div>
```

## Container Queries — Built-in di v4

Container queries memungkinkan styling berdasarkan ukuran parent container, bukan viewport.

```html
<!-- Mark parent sebagai container -->
<div class="@container">
  <!-- Responsive berdasarkan ukuran container -->
  <div class="grid grid-cols-1 @sm:grid-cols-2 @lg:grid-cols-4 gap-4">
    <div class="card">...</div>
  </div>
</div>

<!-- Max-width container query -->
<div class="@container">
  <div class="grid grid-cols-3 @max-md:grid-cols-1">...</div>
</div>

<!-- Container query range -->
<div class="@container">
  <div class="flex @min-md:@max-xl:hidden">...</div>
</div>

<!-- Named container -->
<div class="@container/sidebar">
  <nav class="@md/sidebar:flex-row flex-col">...</nav>
</div>
```

## Responsive Design — Mobile-First

Breakpoints: `sm:640px` → `md:768px` → `lg:1024px` → `xl:1280px` → `2xl:1536px`

Custom breakpoint via `@theme`:
```css
@theme {
  --breakpoint-3xl: 1920px;
}
```

```html
<!-- Mobile-first: default mobile, lalu tambah breakpoint -->
<div class="p-4 md:p-6 lg:p-8">
  <h1 class="text-xl md:text-2xl lg:text-3xl">Judul</h1>
</div>

<!-- Responsive grid -->
<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
  ...
</div>

<!-- Hide/show per breakpoint -->
<div class="block md:hidden">Mobile only</div>
<div class="hidden md:block">Desktop only</div>

<!-- Responsive flex direction -->
<div class="flex flex-col md:flex-row gap-4">
  <div class="w-full md:w-1/3">Sidebar</div>
  <div class="w-full md:w-2/3">Content</div>
</div>
```

## Spacing

v4: Spacing mendukung nilai apapun secara langsung (`mt-17`, `pr-29`, dll).

```html
<!-- Padding -->
<div class="p-4">All sides</div>
<div class="px-4 py-2">Horizontal + vertical</div>
<div class="pt-8 pb-4">Top + bottom</div>

<!-- Margin -->
<div class="m-4">All sides</div>
<div class="mx-auto">Center horizontally</div>
<div class="mt-8 mb-4">Top + bottom</div>

<!-- Gap (flex/grid) -->
<div class="flex gap-2">Small gap</div>
<div class="flex gap-4">Medium gap</div>
<div class="grid gap-6">Large gap</div>

<!-- Space between children -->
<div class="space-y-4">
  <p>Paragraph 1</p>
  <p>Paragraph 2</p>
</div>
```

## Typography

```html
<!-- Size -->
<p class="text-xs">Extra small</p>
<p class="text-sm">Small</p>
<p class="text-base">Base (default)</p>
<p class="text-lg">Large</p>
<p class="text-xl">Extra large</p>
<p class="text-2xl">2X large</p>

<!-- Weight -->
<p class="font-normal">Normal</p>
<p class="font-medium">Medium</p>
<p class="font-semibold">Semibold</p>
<p class="font-bold">Bold</p>

<!-- Color + opacity -->
<p class="text-base-content">Default text</p>
<p class="text-base-content/60">Secondary text (60% opacity)</p>
<p class="text-primary">Primary color</p>
<p class="text-error">Error text</p>

<!-- Truncate -->
<p class="truncate">Very long text that will be truncated...</p>
<p class="line-clamp-2">Text that will show max 2 lines...</p>
```

## Sizing & Positioning

```html
<!-- Size shorthand (width + height sekaligus) -->
<div class="size-12">48px x 48px</div>
<div class="size-full">100% x 100%</div>

<!-- Width -->
<div class="w-full">100%</div>
<div class="w-1/2">50%</div>
<div class="w-96">24rem fixed</div>
<div class="max-w-md mx-auto">Centered container</div>
<div class="min-w-0">Prevent overflow</div>

<!-- Height -->
<div class="h-screen">Full viewport</div>
<div class="h-dvh">Dynamic viewport height (mobile-safe)</div>
<div class="min-h-screen">At least full viewport</div>
<div class="h-64">Fixed height</div>

<!-- Positioning -->
<div class="relative">
  <div class="absolute top-0 right-0">Top right corner</div>
</div>
<div class="sticky top-0 z-10">Sticky header</div>
<div class="fixed bottom-4 right-4">Floating button</div>
```

## Colors — Gunakan Theme Colors

```html
<!-- ✅ Baik — shadcn/ui CSS variable semantic colors -->
<div class="bg-background">Background utama</div>
<div class="bg-muted">Background secondary</div>
<div class="text-foreground">Teks utama</div>
<div class="text-muted-foreground">Teks sekunder</div>
<div class="bg-primary text-primary-foreground">Primary</div>
<div class="bg-destructive text-destructive-foreground">Destructive/Error</div>

<!-- ✅ Opacity via color-mix (v4 — support currentColor) -->
<div class="bg-primary/80">Primary 80% opacity</div>
<div class="border-current/50">currentColor 50% opacity</div>

<!-- ❌ Buruk — hardcoded colors (tidak support dark mode) -->
<div class="bg-white text-gray-900">Hardcoded</div>
<div class="bg-blue-500 text-white">Hardcoded</div>
```

## Gradients — v4 Expanded API

```html
<!-- Linear gradient -->
<div class="bg-linear-to-r from-primary to-secondary">Left to right</div>
<div class="bg-linear-to-br from-primary via-accent to-secondary">Diagonal</div>

<!-- Custom angle -->
<div class="bg-linear-45 from-indigo-500 via-purple-500 to-pink-500">45deg</div>

<!-- Gradient color interpolation -->
<div class="bg-linear-to-r/oklch from-indigo-500 to-teal-400">Smoother via oklch</div>

<!-- Radial gradient -->
<div class="bg-radial from-white to-zinc-900">Radial</div>
<div class="bg-radial-[at_25%_25%] from-white to-zinc-900 to-75%">Custom position</div>

<!-- Conic gradient -->
<div class="bg-conic from-red-500 via-yellow-500 to-red-500">Conic</div>
```

## Borders & Shadows

```html
<!-- Borders — SELALU tentukan warna (default v4 = currentColor) -->
<div class="border border-base-300 rounded-sm">Default border</div>
<div class="border-2 border-primary rounded-box">Primary border</div>
<div class="divide-y divide-base-300">Divider between children</div>

<!-- Shadows (v4 naming) -->
<div class="shadow-xs">Extra small shadow (dulunya shadow-sm)</div>
<div class="shadow-sm">Small shadow (dulunya shadow)</div>
<div class="shadow-md">Medium shadow</div>
<div class="shadow-lg">Large shadow</div>

<!-- Inset shadow & ring stacking (v4 baru) -->
<div class="shadow-sm inset-shadow-xs">Shadow + inset shadow</div>
<div class="ring-1 ring-base-300 inset-ring-1 inset-ring-white/10">Ring layers</div>

<!-- Rounded (v4 naming) -->
<div class="rounded-[var(--radius)]">shadcn/ui border radius (theme-aware via CSS var)</div>
<div class="rounded-sm">Tailwind rounded (dulunya rounded)</div>
<div class="rounded-xs">Extra small (dulunya rounded-sm)</div>
<div class="rounded-lg">Large rounded</div>
```

## Transitions & Animations

```html
<!-- Hover effects -->
<div class="transition-colors hover:bg-base-200">Hover background</div>
<button class="btn transition-transform hover:scale-105">Scale on hover</button>

<!-- Opacity -->
<div class="opacity-0 transition-opacity duration-300"
     :class="{ 'opacity-100': show }">
  Fade in/out
</div>

<!-- @starting-style — animasi saat elemen muncul (v4 baru) -->
<div popover id="my-popover"
     class="transition-discrete starting:open:opacity-0 open:opacity-100 opacity-0">
  Animate on appear
</div>
```

## 3D Transforms — Baru di v4

```html
<div class="perspective-distant">
  <div class="rotate-x-12 rotate-z-6 transform-3d">
    3D rotated element
  </div>
</div>

<!-- Available: rotate-x-*, rotate-y-*, rotate-z-*, scale-z-*, translate-z-* -->
<!-- perspective-*, perspective-origin-* -->
```

## New Variants — v4

```html
<!-- not-* — style saat TIDAK match condition -->
<div class="not-hover:opacity-75">Dim when not hovered</div>
<div class="not-last:mb-4">Margin kecuali elemen terakhir</div>

<!-- in-* — seperti group-* tanpa perlu class "group" -->
<div class="in-data-active:font-bold">Bold when parent has data-active</div>

<!-- nth-* variants -->
<li class="nth-odd:bg-base-200">Zebra striping</li>
<li class="nth-3:font-bold">Every 3rd item</li>

<!-- inert variant -->
<div class="inert:opacity-50 inert:pointer-events-none">Disabled area</div>
```

## Field Sizing — Baru di v4

```html
<!-- Auto-resize textarea tanpa JavaScript -->
<textarea class="field-sizing-content textarea" placeholder="Type here..."></textarea>
```

## Overflow & Scrolling

```html
<!-- Scrollable container -->
<div class="overflow-x-auto">
  <table class="table">...</table>
</div>

<!-- Scrollable list -->
<div class="h-64 overflow-y-auto">
  <ul>...</ul>
</div>

<!-- Hide overflow -->
<div class="overflow-hidden rounded-lg">
  <img class="w-full" src="..." alt="..." />
</div>
```

## CSS-First Configuration — @theme

v4 mengganti `tailwind.config.js` dengan `@theme` di CSS:

```css
@import "tailwindcss";

@theme {
  --font-display: "Satoshi", "sans-serif";
  --breakpoint-3xl: 1920px;
  --color-brand-500: oklch(0.84 0.18 117.33);
  --ease-fluid: cubic-bezier(0.3, 0, 0, 1);
  --spacing: 0.25rem; /* base spacing unit */
}
```

Custom utility di v4:

```css
/* ❌ v3 — @layer tidak lagi dipakai untuk custom utilities */
@layer utilities {
  .tab-4 { tab-size: 4; }
}

/* ✅ v4 — gunakan @utility */
@utility tab-4 {
  tab-size: 4;
}
```
