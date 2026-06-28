---
name: Ihsan Design System
colors:
  surface: '#f8f9fa'
  surface-dim: '#d9dadb'
  surface-bright: '#f8f9fa'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f3f4f5'
  surface-container: '#edeeef'
  surface-container-high: '#e7e8e9'
  surface-container-highest: '#e1e3e4'
  on-surface: '#191c1d'
  on-surface-variant: '#3f4944'
  inverse-surface: '#2e3132'
  inverse-on-surface: '#f0f1f2'
  outline: '#6f7a74'
  outline-variant: '#bec9c3'
  surface-tint: '#086b53'
  primary: '#005440'
  on-primary: '#ffffff'
  primary-container: '#0f6e56'
  on-primary-container: '#9aedcf'
  inverse-primary: '#84d6b9'
  secondary: '#795900'
  on-secondary: '#ffffff'
  secondary-container: '#fcc340'
  on-secondary-container: '#6f5100'
  tertiary: '#00552f'
  on-tertiary: '#ffffff'
  tertiary-container: '#00703f'
  on-tertiary-container: '#94f0b3'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#a0f3d4'
  primary-fixed-dim: '#84d6b9'
  on-primary-fixed: '#002117'
  on-primary-fixed-variant: '#00513e'
  secondary-fixed: '#ffdea0'
  secondary-fixed-dim: '#f6be3b'
  on-secondary-fixed: '#261900'
  on-secondary-fixed-variant: '#5c4300'
  tertiary-fixed: '#9af6b8'
  tertiary-fixed-dim: '#7ed99e'
  on-tertiary-fixed: '#00210f'
  on-tertiary-fixed-variant: '#00522d'
  background: '#f8f9fa'
  on-background: '#191c1d'
  surface-variant: '#e1e3e4'
typography:
  display-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 40px
    fontWeight: '700'
    lineHeight: 48px
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
  headline-lg-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 24px
    fontWeight: '700'
    lineHeight: 32px
  title-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
  body-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  label-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.5px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  base: 8px
  container-padding: 20px
  stack-gap: 16px
  grid-gutter: 12px
  margin-mobile: 16px
  margin-tablet: 32px
  margin-desktop: auto
---

## Brand & Style

The design system is centered on the concept of *Ihsan*—excellence and spiritual beauty. It is specifically tailored for Indonesian pilgrims (Jamaah Haji), prioritizing clarity, ease of use, and a sense of sacred tranquility. The brand personality is **Devout**, **Reliable**, and **Guiding**.

The visual style is **Corporate Modern with a Flat Aesthetic**. By eschewing shadows and complex gradients, the design system focuses on high-quality typography and structured information architecture. This ensures that the UI remains performant and readable under the bright sunlight of Saudi Arabia, while providing a trustworthy digital companion for a life-changing journey. The emotional response should be one of "Ketenangan" (Calmness) and "Kepastian" (Certainty).

## Colors

This design system utilizes a high-contrast palette rooted in Islamic tradition. The primary color is a deep Teal Green, symbolizing growth and spirituality. 

- **Primary (#0F6E56):** Used for main actions, headers, and branding elements.
- **Secondary (#DAA520):** A muted gold used sparingly for highlights or "Special" milestones (e.g., reaching the Kaaba).
- **Status Colors:** 
    - **Selesai (Completed):** Emerald Green (#28A745) signifies successful completion of a ritual or task.
    - **Menunggu (Pending):** A neutral Slate Gray (#6C757D) denotes steps yet to be taken.
- **Backgrounds:** Pure white (#FFFFFF) is the standard background to ensure maximum legibility for Indonesian labels, with light gray (#F8F9FA) used for section nesting.

## Typography

The design system employs **Plus Jakarta Sans**, a modern humanist typeface that offers excellent legibility and a friendly, approachable character. 

### Guidelines:
- **Language:** All text must be in Indonesian. Use formal yet accessible language (*Bahasa Baku yang Ramah*).
- **Hierarchy:** Use bold weights for headers to ensure pilgrims can quickly scan information like "Jadwal Manasik" or "Lokasi Hotel."
- **Readability:** Maintain a minimum body text size of 16px to accommodate an older demographic of pilgrims who may have visual impairments.
- **Arabic Text:** When displaying Quranic verses or prayers (Doa), use a specialized Naskh-style font paired with the primary sans-serif for translations.

## Layout & Spacing

This design system uses a **Fluid Grid** model optimized for mobile-first usage, as pilgrims will primarily interact via smartphones during their journey.

- **Grid:** A 4-column grid for mobile and a 12-column grid for tablet/desktop. 
- **Spacing Rhythm:** An 8px linear scale ensures consistent vertical rhythm.
- **Safe Areas:** Generous 20px padding at the edges of screens to prevent accidental touches and improve focus.
- **Mobile Reflow:** In mobile view, cards and list items span the full width of the container minus the margins. On tablet, elements should utilize multi-column layouts to avoid excessively long line lengths.

## Elevation & Depth

To maintain a clean and trustworthy "Flat" aesthetic as requested, this design system does not use ambient shadows. Depth is communicated through **Tonal Layering** and **Structural Outlines**.

- **Surface Tiers:** The base background is white (#FFFFFF). Secondary sections or containers use a light gray (#F8F9FA) or a very light tint of the primary color (#E7F1EE) to create separation.
- **Outlines:** Instead of shadows, use 1px solid borders in a light neutral shade (#E9ECEF) to define card boundaries.
- **Active States:** Active or pressed states are indicated by subtle background color shifts (e.g., darkening the button color by 10%) rather than an increase in elevation.

## Shapes

The design system uses a **Rounded** shape language to evoke a feeling of safety and comfort. 

- **Cards & Modals:** Use a 16px (`rounded-lg`) corner radius to soften the interface.
- **Buttons:** Primary buttons use a 12px radius, striking a balance between a professional tool and a friendly guide.
- **Icons:** Use icons with rounded terminals and consistent stroke weights (2px) to match the typography. Avoid sharp, aggressive geometric icons.

## Components

### Buttons (Tombol)
- **Primary:** Filled with #0F6E56, white text, 12px rounded corners. Label: "Simpan" or "Lanjutkan."
- **Secondary:** Outlined with #0F6E56, transparent background. Label: "Kembali" or "Batal."

### Chips (Lencana Status)
- **Selesai (Completed):** Green background (#D4EDDA) with dark green text (#155724).
- **Menunggu (Pending):** Light gray background (#E2E3E5) with dark gray text (#383D41).
- Used for tracking ritual progress (e.g., "Tawaf: Selesai").

### Cards (Kartu)
- White background, 1px #E9ECEF border, 16px padding.
- Used for "Informasi Kloter," "Detail Hotel," and "Jadwal Harian."

### Input Fields (Kolom Input)
- Top-aligned labels in Indonesian.
- 1px border that turns #0F6E56 on focus.
- No shadows on focus; use a subtle 2px colored ring if necessary for accessibility.

### Progress Trackers (Pelacak Kemajuan)
- A vertical stepped list for Hajj rituals. 
- A checkmark icon for "Selesai" and a simple circle for "Menunggu."
- Connecting lines should be 2px thick, using the primary teal color for completed segments.

### Navigation (Navigasi)
- Bottom navigation bar for mobile with 4 key icons: *Beranda* (Home), *Ibadah* (Rituals), *Peta* (Map), and *Profil* (Profile).