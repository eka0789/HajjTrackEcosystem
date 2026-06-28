---
name: shadcn-display-feedback
description: Contoh kode lengkap komponen shadcn/ui kategori DATA DISPLAY (Card, Table, DataTable, Badge, Avatar, Accordion, Collapsible, HoverCard, Progress, Skeleton, ScrollArea) dan FEEDBACK (Alert, Toast/Sonner, Tooltip). Load saat task melibatkan tabel, card, badge, alert, loading, atau tampilan data.
---

# shadcn/ui — Data Display & Feedback

## Card

```tsx
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"

// Stats card
function StatsCard({ title, value, description, icon, trend }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        {icon}
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        <p className="text-xs text-muted-foreground">{description}</p>
      </CardContent>
    </Card>
  )
}

// Content card dengan footer
<Card className="w-[350px]">
  <CardHeader>
    <CardTitle>Buat Akun</CardTitle>
    <CardDescription>Masukkan data untuk mendaftar.</CardDescription>
  </CardHeader>
  <CardContent>
    {/* form fields */}
  </CardContent>
  <CardFooter className="flex justify-between">
    <Button variant="outline">Batal</Button>
    <Button>Daftar</Button>
  </CardFooter>
</Card>
```

---

## Table (Basic)

```tsx
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"

interface Subscription {
  id: string
  toolName: string
  department: string
  renewalDate: string
  monthlyCost: number
  status: "active" | "expiring_soon" | "expired" | "cancelled"
}

function SubscriptionTable({ subscriptions }: { subscriptions: Subscription[] }) {
  return (
    <Table>
      <TableCaption>Daftar langganan aktif.</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead>Nama Tool</TableHead>
          <TableHead>Departemen</TableHead>
          <TableHead>Tanggal Perpanjang</TableHead>
          <TableHead className="text-right">Biaya/Bulan</TableHead>
          <TableHead>Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {subscriptions.map((sub) => (
          <TableRow key={sub.id} className="hover:bg-muted/50">
            <TableCell className="font-medium">{sub.toolName}</TableCell>
            <TableCell>{sub.department}</TableCell>
            <TableCell>{sub.renewalDate}</TableCell>
            <TableCell className="text-right">
              {new Intl.NumberFormat("id-ID", { style: "currency", currency: "USD" }).format(sub.monthlyCost)}
            </TableCell>
            <TableCell>
              <StatusBadge status={sub.status} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
```

---

## DataTable dengan TanStack Table

```tsx
"use client"

import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  useReactTable,
  getSortedRowModel,
  SortingState,
  getFilteredRowModel,
  getPaginationRowModel,
} from "@tanstack/react-table"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useState } from "react"
import { ArrowUpDown } from "lucide-react"

// Definisi kolom
const columns: ColumnDef<Subscription>[] = [
  {
    accessorKey: "toolName",
    header: ({ column }) => (
      <Button
        variant="ghost"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        className="-ml-4"
      >
        Nama Tool
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
  },
  {
    accessorKey: "department",
    header: "Departemen",
  },
  {
    accessorKey: "renewalDate",
    header: ({ column }) => (
      <Button
        variant="ghost"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        className="-ml-4"
      >
        Tanggal Perpanjang
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
  },
  {
    accessorKey: "monthlyCost",
    header: () => <div className="text-right">Biaya/Bulan</div>,
    cell: ({ row }) => {
      const amount = parseFloat(row.getValue("monthlyCost"))
      return (
        <div className="text-right font-medium">
          {new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount)}
        </div>
      )
    },
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => <StatusBadge status={row.getValue("status")} />,
  },
  {
    id: "actions",
    cell: ({ row }) => <RowActions row={row} />,
  },
]

// Komponen tabel
function DataTable({ data }: { data: Subscription[] }) {
  const [sorting, setSorting] = useState<SortingState>([])
  const [globalFilter, setGlobalFilter] = useState("")

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    state: { sorting, globalFilter },
  })

  return (
    <div className="space-y-4">
      <Input
        placeholder="Cari tool atau departemen..."
        value={globalFilter}
        onChange={(e) => setGlobalFilter(e.target.value)}
        className="max-w-sm"
        data-testid="table-search-input"
      />

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id}>
                    {header.isPlaceholder
                      ? null
                      : flexRender(header.column.columnDef.header, header.getContext())}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow key={row.id} data-state={row.getIsSelected() && "selected"}>
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-24 text-center">
                  Tidak ada data.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Menampilkan {table.getFilteredRowModel().rows.length} data
        </p>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
          >
            Sebelumnya
          </Button>
          <span className="text-sm">
            Halaman {table.getState().pagination.pageIndex + 1} dari {table.getPageCount()}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
          >
            Berikutnya
          </Button>
        </div>
      </div>
    </div>
  )
}
```

---

## Badge

```tsx
import { Badge } from "@/components/ui/badge"

// Variant
<Badge>Default</Badge>
<Badge variant="secondary">Secondary</Badge>
<Badge variant="outline">Outline</Badge>
<Badge variant="destructive">Destructive</Badge>

// Status badge dengan warna kustom via className
function StatusBadge({ status }: { status: string }) {
  const variantMap: Record<string, string> = {
    active: "bg-green-100 text-green-800 border-green-200 hover:bg-green-100",
    expiring_soon: "bg-yellow-100 text-yellow-800 border-yellow-200 hover:bg-yellow-100",
    expired: "bg-red-100 text-red-800 border-red-200 hover:bg-red-100",
    cancelled: "bg-gray-100 text-gray-600 border-gray-200 hover:bg-gray-100",
  }
  const labelMap: Record<string, string> = {
    active: "Aktif",
    expiring_soon: "Hampir Berakhir",
    expired: "Kadaluarsa",
    cancelled: "Dibatalkan",
  }
  return (
    <Badge
      variant="outline"
      className={cn(variantMap[status] ?? "border-gray-200")}
    >
      {labelMap[status] ?? status}
    </Badge>
  )
}
```

---

## Avatar

```tsx
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

// Basic
<Avatar>
  <AvatarImage src="/avatars/john.jpg" alt="John Doe" />
  <AvatarFallback>JD</AvatarFallback>
</Avatar>

// Grup avatar
<div className="flex -space-x-2">
  {users.map((user) => (
    <Avatar key={user.id} className="border-2 border-background">
      <AvatarImage src={user.avatar} alt={user.name} />
      <AvatarFallback>{user.name.slice(0, 2).toUpperCase()}</AvatarFallback>
    </Avatar>
  ))}
</div>
```

---

## Alert

```tsx
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { InfoIcon, AlertTriangleIcon, CheckCircle2Icon, XCircleIcon } from "lucide-react"

// Info
<Alert>
  <InfoIcon className="h-4 w-4" />
  <AlertTitle>Informasi</AlertTitle>
  <AlertDescription>Data sedang diproses, harap tunggu.</AlertDescription>
</Alert>

// Destructive (error)
<Alert variant="destructive">
  <XCircleIcon className="h-4 w-4" />
  <AlertTitle>Error</AlertTitle>
  <AlertDescription>{errorMessage}</AlertDescription>
</Alert>

// Warning (dengan class kustom — shadcn belum punya variant warning bawaan)
<Alert className="border-yellow-200 bg-yellow-50 text-yellow-800 [&>svg]:text-yellow-600">
  <AlertTriangleIcon className="h-4 w-4" />
  <AlertTitle>Perhatian</AlertTitle>
  <AlertDescription>Langganan ini akan berakhir dalam 7 hari.</AlertDescription>
</Alert>

// Success
<Alert className="border-green-200 bg-green-50 text-green-800 [&>svg]:text-green-600">
  <CheckCircle2Icon className="h-4 w-4" />
  <AlertTitle>Berhasil</AlertTitle>
  <AlertDescription>Data berhasil disimpan.</AlertDescription>
</Alert>
```

---

## Toast dengan Sonner (Direkomendasikan)

```tsx
// 1. Setup: tambahkan Toaster di root layout
import { Toaster } from "@/components/ui/sonner"
// app/layout.tsx
<body>
  {children}
  <Toaster richColors position="top-right" />
</body>

// 2. Gunakan di komponen
import { toast } from "sonner"

// Tipe toast
toast("Pesan default")
toast.success("Data berhasil disimpan")
toast.error("Gagal menyimpan data")
toast.warning("Langganan hampir berakhir")
toast.info("Pembaruan tersedia")

// Dengan loading state
const promise = saveData()
toast.promise(promise, {
  loading: "Menyimpan...",
  success: "Data berhasil disimpan",
  error: "Gagal menyimpan data",
})

// Dengan action button
toast("Data dihapus", {
  action: {
    label: "Undo",
    onClick: () => undoDelete(),
  },
})

// Dengan deskripsi
toast.error("Validasi gagal", {
  description: "Email sudah terdaftar di sistem.",
})
```

---

## Skeleton (Loading Placeholder)

```tsx
import { Skeleton } from "@/components/ui/skeleton"

// Loading card
function CardSkeleton() {
  return (
    <div className="space-y-3">
      <Skeleton className="h-[125px] w-full rounded-xl" />
      <div className="space-y-2">
        <Skeleton className="h-4 w-[250px]" />
        <Skeleton className="h-4 w-[200px]" />
      </div>
    </div>
  )
}

// Loading table rows
function TableSkeleton({ rows = 5 }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-4">
          <Skeleton className="h-4 w-[200px]" />
          <Skeleton className="h-4 w-[150px]" />
          <Skeleton className="h-4 w-[100px]" />
          <Skeleton className="h-6 w-[80px] rounded-full" />
        </div>
      ))}
    </div>
  )
}

// Loading stats cards
function StatsSkeleton() {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <Card key={i}>
          <CardHeader className="space-y-0 pb-2">
            <Skeleton className="h-4 w-[100px]" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-8 w-[60px]" />
            <Skeleton className="mt-1 h-3 w-[120px]" />
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
```

---

## Progress

```tsx
import { Progress } from "@/components/ui/progress"
import { useEffect, useState } from "react"

// Static
<Progress value={66} className="w-full" />

// Animated loading
function ProgressDemo() {
  const [progress, setProgress] = useState(13)

  useEffect(() => {
    const timer = setTimeout(() => setProgress(66), 500)
    return () => clearTimeout(timer)
  }, [])

  return <Progress value={progress} className="w-[60%]" />
}
```

---

## Tooltip

```tsx
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { Button } from "@/components/ui/button"

// TooltipProvider harus di level atas (bisa di layout)
<TooltipProvider>
  <Tooltip>
    <TooltipTrigger asChild>
      <Button variant="outline" size="icon">
        <InfoIcon className="h-4 w-4" />
        <span className="sr-only">Info</span>
      </Button>
    </TooltipTrigger>
    <TooltipContent>
      <p>Informasi tambahan di sini.</p>
    </TooltipContent>
  </Tooltip>
</TooltipProvider>

// Tooltip di atas teks terpotong (notes kolom tabel)
<TooltipProvider>
  <Tooltip>
    <TooltipTrigger className="max-w-[150px] truncate text-left">
      {longNoteText}
    </TooltipTrigger>
    <TooltipContent className="max-w-xs">
      <p>{longNoteText}</p>
    </TooltipContent>
  </Tooltip>
</TooltipProvider>
```

---

## Accordion

```tsx
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"

// Single (hanya satu terbuka)
<Accordion type="single" collapsible className="w-full">
  <AccordionItem value="item-1">
    <AccordionTrigger>Detail Langganan</AccordionTrigger>
    <AccordionContent>
      Informasi detail tentang langganan Slack untuk tim Engineering.
    </AccordionContent>
  </AccordionItem>
  <AccordionItem value="item-2">
    <AccordionTrigger>Riwayat Pembayaran</AccordionTrigger>
    <AccordionContent>
      {/* payment history */}
    </AccordionContent>
  </AccordionItem>
</Accordion>

// Multiple (bisa beberapa terbuka)
<Accordion type="multiple">
  {/* items */}
</Accordion>
```

---

## Collapsible

```tsx
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import { ChevronsUpDown } from "lucide-react"
import { useState } from "react"

function CollapsibleSection({ title, children }) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen} className="space-y-2">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold">{title}</h4>
        <CollapsibleTrigger asChild>
          <Button variant="ghost" size="sm" className="w-9 p-0">
            <ChevronsUpDown className="h-4 w-4" />
            <span className="sr-only">Toggle</span>
          </Button>
        </CollapsibleTrigger>
      </div>
      <CollapsibleContent className="space-y-2">
        {children}
      </CollapsibleContent>
    </Collapsible>
  )
}
```

---

## ScrollArea

```tsx
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"

// Container dengan scrollbar kustom
<ScrollArea className="h-72 w-48 rounded-md border">
  <div className="p-4">
    <h4 className="mb-4 text-sm font-medium leading-none">Departemen</h4>
    {departments.map((dept) => (
      <div key={dept}>
        <div className="text-sm">{dept}</div>
        <Separator className="my-2" />
      </div>
    ))}
  </div>
</ScrollArea>
```
