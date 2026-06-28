---
name: shadcn-patterns
description: Load skill ini saat membuat UI, komponen, halaman, form, modal, tabel, navigasi, atau styling apapun di project yang pakai shadcn/ui. Berisi aturan shadcn-first dan referensi komponen lengkap. Load skill kategori untuk contoh kode lengkap.
---

# shadcn/ui Patterns — Standar UI Components

## Aturan Utama: shadcn-first

- Komponen shadcn/ui **WAJIB** digunakan terlebih dahulu untuk semua UI standard
- ❌ **DILARANG** raw Tailwind utilities untuk komponen yang sudah ada di shadcn/ui
- ✅ Tailwind utilities **BOLEH** untuk layout, spacing, dan kustomisasi di atas shadcn/ui
- ✅ Semua elemen interaktif **WAJIB** punya `data-testid` (lihat skill `html-standards`)

```tsx
// ✅ Baik — shadcn/ui component
import { Button } from "@/components/ui/button"
<Button variant="default">Simpan</Button>

// ❌ Buruk — raw Tailwind untuk button
<button className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600">Simpan</button>
```

---

## Cara Kerja shadcn/ui

shadcn/ui **BUKAN** npm package seperti DaisyUI. Komponen di-generate ke dalam project lokal:

```bash
# Install komponen ke project (hanya sekali per komponen)
npx shadcn@latest add button
npx shadcn@latest add dialog
npx shadcn@latest add table

# Install beberapa sekaligus
npx shadcn@latest add button dialog table card badge
```

Setelah diinstall, komponen ada di `components/ui/` dan **bisa dimodifikasi langsung**.

```
components/
  ui/
    button.tsx        ← bisa dimodifikasi
    dialog.tsx
    table.tsx
    card.tsx
    badge.tsx
lib/
  utils.ts            ← berisi fungsi cn()
```

---

## Import Pattern

```tsx
// Selalu import dari @/components/ui/<component>
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"

// JANGAN import langsung dari radix-ui
// ❌ import * as DialogPrimitive from "@radix-ui/react-dialog"
```

---

## cn() Utility — WAJIB untuk Conditional Classes

`cn()` ada di `lib/utils.ts` — menggabungkan `clsx` + `tailwind-merge`:

```tsx
import { cn } from "@/lib/utils"

// Conditional class
<div className={cn(
  "base-class",
  isActive && "active-class",
  variant === "destructive" && "text-red-500"
)} />

// Override class dari component props
function Card({ className, ...props }) {
  return <div className={cn("rounded-lg border p-4", className)} {...props} />
}
```

---

## Theming — CSS Variables

shadcn/ui menggunakan CSS variables untuk theming. **Jangan hardcode warna Tailwind langsung** untuk elemen UI — gunakan semantic CSS variables:

```css
/* globals.css — CSS variables yang bisa dikustomisasi */
:root {
  --background: 0 0% 100%;
  --foreground: 222.2 47.4% 11.2%;
  --primary: 222.2 47.4% 11.2%;
  --primary-foreground: 210 40% 98%;
  --secondary: 210 40% 96.1%;
  --secondary-foreground: 222.2 47.4% 11.2%;
  --muted: 210 40% 96.1%;
  --muted-foreground: 215.4 16.3% 46.9%;
  --accent: 210 40% 96.1%;
  --accent-foreground: 222.2 47.4% 11.2%;
  --destructive: 0 100% 50%;
  --destructive-foreground: 210 40% 98%;
  --border: 214.3 31.8% 91.4%;
  --input: 214.3 31.8% 91.4%;
  --ring: 215 20.2% 65.1%;
  --radius: 0.5rem;
}
```

Gunakan class semantic bukan warna langsung:
```tsx
// ✅ Gunakan class semantic shadcn
<p className="text-muted-foreground">Teks sekunder</p>
<div className="bg-background border-border">...</div>

// ❌ Hindari hardcode warna untuk elemen UI
<p className="text-gray-500">Teks sekunder</p>
```

---

## Dark Mode

Tambahkan class `dark` ke `<html>` atau gunakan `next-themes`:

```tsx
// app/layout.tsx
import { ThemeProvider } from "next-themes"

export default function RootLayout({ children }) {
  return (
    <html suppressHydrationWarning>
      <body>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          {children}
        </ThemeProvider>
      </body>
    </html>
  )
}
```

---

## Referensi Komponen shadcn/ui

> Untuk contoh kode lengkap, load skill kategori yang sesuai:
> - `shadcn-actions-input` — Button, Dialog, AlertDialog, Sheet, DropdownMenu, Form, Input, Select, Checkbox, Switch, dll
> - `shadcn-display-feedback` — Card, Table, Badge, Avatar, Alert, Toast, Skeleton, Progress, Tooltip, Accordion, dll
> - `shadcn-nav-layout` — NavigationMenu, Tabs, Breadcrumb, Pagination, Sidebar, Separator, ScrollArea, dll

### ACTIONS & OVERLAY → `shadcn-actions-input`

| Komponen | Install | Deskripsi |
|----------|---------|-----------|
| Button | `add button` | 6 variant: default, destructive, outline, secondary, ghost, link |
| Dialog | `add dialog` | Modal dengan backdrop |
| AlertDialog | `add alert-dialog` | Konfirmasi destructive action |
| Sheet | `add sheet` | Slide-in panel (kanan/kiri/atas/bawah) |
| Drawer | `add drawer` | Drawer dari bawah (mobile-friendly) |
| DropdownMenu | `add dropdown-menu` | Menu dropdown dengan keyboard nav |
| ContextMenu | `add context-menu` | Right-click menu |
| Popover | `add popover` | Floating panel kecil |
| Command | `add command` | Command palette / search |
| Tooltip | `add tooltip` | Hover tooltip |

### DATA INPUT → `shadcn-actions-input`

| Komponen | Install | Deskripsi |
|----------|---------|-----------|
| Form | `add form` | React Hook Form + Zod integration |
| Input | `add input` | Text input |
| Textarea | `add textarea` | Multi-line input |
| Select | `add select` | Native-style dropdown select |
| Combobox | `add combobox` | Searchable select (Command + Popover) |
| Checkbox | `add checkbox` | Boolean toggle |
| RadioGroup | `add radio-group` | Single choice dari beberapa opsi |
| Switch | `add switch` | Toggle on/off |
| Slider | `add slider` | Range slider |
| DatePicker | `add calendar popover` | Date selection |
| InputOTP | `add input-otp` | OTP input |
| Label | `add label` | Form label |

### DATA DISPLAY → `shadcn-display-feedback`

| Komponen | Install | Deskripsi |
|----------|---------|-----------|
| Card | `add card` | Container dengan header/content/footer |
| Table | `add table` | HTML table dengan styling |
| DataTable | `add table` + tanstack | Table dengan sorting/filtering/pagination |
| Badge | `add badge` | Status label kecil |
| Avatar | `add avatar` | Gambar profil dengan fallback |
| Accordion | `add accordion` | Expandable content sections |
| Collapsible | `add collapsible` | Toggle show/hide section |
| HoverCard | `add hover-card` | Preview card on hover |
| Progress | `add progress` | Progress bar |
| Skeleton | `add skeleton` | Loading placeholder |
| Separator | `add separator` | Horizontal/vertical divider |
| ScrollArea | `add scroll-area` | Custom scrollbar container |
| AspectRatio | `add aspect-ratio` | Maintain aspect ratio |

### FEEDBACK → `shadcn-display-feedback`

| Komponen | Install | Deskripsi |
|----------|---------|-----------|
| Alert | `add alert` | Inline alert message |
| Toast / Sonner | `add sonner` | Toast notification |
| Toaster | `add toaster` | Toast container (lama) |

### NAVIGATION → `shadcn-nav-layout`

| Komponen | Install | Deskripsi |
|----------|---------|-----------|
| NavigationMenu | `add navigation-menu` | Top navigation |
| Tabs | `add tabs` | Tab switching |
| Breadcrumb | `add breadcrumb` | Path navigation |
| Pagination | `add pagination` | Page navigation |
| Sidebar | `add sidebar` | Collapsible sidebar layout |

---

## Referensi Cepat — Kapan Pakai shadcn vs Tailwind

| Kebutuhan | Gunakan | Bukan |
|---|---|---|
| Button | `<Button variant="default">` | `<button className="px-4 py-2 bg-blue-500...">` |
| Card | `<Card><CardContent>` | `<div className="border rounded-lg p-4 shadow">` |
| Form input | `<Input />` | `<input className="border rounded px-3 py-2">` |
| Select | `<Select>` | `<select className="border rounded px-3">` |
| Textarea | `<Textarea />` | `<textarea className="border rounded px-3">` |
| Checkbox | `<Checkbox />` | `<input type="checkbox" className="...">` |
| Toggle | `<Switch />` | Custom CSS switch |
| Alert | `<Alert>` | `<div className="bg-red-100 border-red-500 p-4">` |
| Modal | `<Dialog>` | Custom div + backdrop |
| Dropdown | `<DropdownMenu>` | Custom div + JS toggle |
| Table | `<Table>` | `<table className="border-collapse w-full">` |
| Badge | `<Badge>` | `<span className="text-xs px-2 py-1 rounded-full">` |
| Loading | `<Skeleton />` | Custom pulse animation |
| Toast | `toast()` via sonner | Custom fixed div |
| Tooltip | `<Tooltip>` | Custom CSS tooltip |
| Accordion | `<Accordion>` | Custom JS toggle |
| Avatar | `<Avatar>` | `<img className="rounded-full">` |
| Navbar | `<NavigationMenu>` | `<div className="flex items-center justify-between">` |
| Tabs | `<Tabs>` | Custom tab implementation |
| Sidebar | `<Sidebar>` | Custom sidebar + JS |
| Layout/spacing | Tailwind utilities | — |
| Custom sizing | Tailwind utilities | — |
| Responsive | Tailwind breakpoints | — |

---

## Jangan Lakukan

- ❌ Import dari `@radix-ui/*` langsung — selalu via `@/components/ui/`
- ❌ Copy-paste komponen dari internet tanpa `npx shadcn add` — komponen tidak akan tersync
- ❌ Hapus atau overwrite `components/ui/` file tanpa alasan — komponen tersebut bisa di-upgrade
- ❌ Gunakan raw Tailwind untuk hal yang sudah ada komponen shadcn/ui-nya
- ❌ Hardcode warna Tailwind (`text-gray-500`, `bg-blue-600`) untuk semantic UI — gunakan CSS variables
