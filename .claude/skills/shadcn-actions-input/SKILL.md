---
name: shadcn-actions-input
description: Contoh kode lengkap komponen shadcn/ui kategori ACTIONS (Button, Dialog, AlertDialog, Sheet, Drawer, DropdownMenu, ContextMenu, Popover, Command, Tooltip) dan DATA INPUT (Form+RHF+Zod, Input, Textarea, Select, Combobox, Checkbox, RadioGroup, Switch, Slider, DatePicker, InputOTP). Load saat task melibatkan form, input, button, modal, atau interaksi user.
---

# shadcn/ui — Actions & Data Input

## Button

```tsx
import { Button } from "@/components/ui/button"

// Semua variant
<Button variant="default">Default</Button>
<Button variant="destructive">Hapus</Button>
<Button variant="outline">Outline</Button>
<Button variant="secondary">Secondary</Button>
<Button variant="ghost">Ghost</Button>
<Button variant="link">Link</Button>

// Size
<Button size="sm">Kecil</Button>
<Button size="default">Normal</Button>
<Button size="lg">Besar</Button>
<Button size="icon"><TrashIcon /></Button>

// Loading state
<Button disabled={isLoading}>
  {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
  Simpan
</Button>

// Dengan icon
import { PlusIcon } from "lucide-react"
<Button>
  <PlusIcon className="mr-2 h-4 w-4" />
  Tambah Data
</Button>
```

---

## Dialog (Modal)

```tsx
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"

// Controlled (dari parent)
function EditModal({ open, onOpenChange, onSave }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Edit Profil</DialogTitle>
          <DialogDescription>
            Ubah data profil Anda di sini. Klik simpan jika sudah selesai.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          {/* form fields */}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Batal
          </Button>
          <Button onClick={onSave}>Simpan</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// Uncontrolled (self-contained trigger)
<Dialog>
  <DialogTrigger asChild>
    <Button variant="outline">Edit</Button>
  </DialogTrigger>
  <DialogContent>
    <DialogHeader>
      <DialogTitle>Judul</DialogTitle>
    </DialogHeader>
    {/* konten */}
  </DialogContent>
</Dialog>
```

---

## AlertDialog (Konfirmasi Destructive)

```tsx
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"

function DeleteConfirm({ itemName, onConfirm }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="destructive" size="sm">Hapus</Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Hapus {itemName}?</AlertDialogTitle>
          <AlertDialogDescription>
            Tindakan ini tidak bisa dibatalkan. Data akan dihapus permanen dari server.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Batal</AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            Hapus
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
```

---

## Sheet (Slide-in Panel)

```tsx
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetFooter,
  SheetClose,
} from "@/components/ui/sheet"

// side: "right" | "left" | "top" | "bottom" (default: "right")
<Sheet>
  <SheetTrigger asChild>
    <Button variant="outline">Filter</Button>
  </SheetTrigger>
  <SheetContent side="right">
    <SheetHeader>
      <SheetTitle>Filter Data</SheetTitle>
      <SheetDescription>Pilih filter yang ingin diterapkan.</SheetDescription>
    </SheetHeader>

    <div className="grid gap-4 py-4">
      {/* filter fields */}
    </div>

    <SheetFooter>
      <SheetClose asChild>
        <Button variant="outline">Tutup</Button>
      </SheetClose>
      <Button>Terapkan Filter</Button>
    </SheetFooter>
  </SheetContent>
</Sheet>
```

---

## DropdownMenu

```tsx
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuCheckboxItem,
  DropdownMenuRadioItem,
  DropdownMenuRadioGroup,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"
import { MoreHorizontal } from "lucide-react"

// Menu aksi per row tabel
<DropdownMenu>
  <DropdownMenuTrigger asChild>
    <Button variant="ghost" className="h-8 w-8 p-0" data-testid="row-actions-trigger">
      <MoreHorizontal className="h-4 w-4" />
      <span className="sr-only">Buka menu</span>
    </Button>
  </DropdownMenuTrigger>
  <DropdownMenuContent align="end">
    <DropdownMenuLabel>Aksi</DropdownMenuLabel>
    <DropdownMenuSeparator />
    <DropdownMenuItem onClick={() => onEdit(row)}>
      Edit
    </DropdownMenuItem>
    <DropdownMenuItem
      onClick={() => onDelete(row)}
      className="text-destructive focus:text-destructive"
    >
      Hapus
    </DropdownMenuItem>
  </DropdownMenuContent>
</DropdownMenu>
```

---

## Popover

```tsx
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Button } from "@/components/ui/button"

<Popover>
  <PopoverTrigger asChild>
    <Button variant="outline">Buka Popover</Button>
  </PopoverTrigger>
  <PopoverContent className="w-80">
    <div className="grid gap-4">
      <div className="space-y-2">
        <h4 className="font-medium leading-none">Dimensi</h4>
        <p className="text-sm text-muted-foreground">
          Atur dimensi untuk layer.
        </p>
      </div>
      {/* konten popover */}
    </div>
  </PopoverContent>
</Popover>
```

---

## Form dengan React Hook Form + Zod (POLA UTAMA)

```tsx
"use client"

import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"

// 1. Define schema Zod
const formSchema = z.object({
  username: z.string().min(3, "Minimal 3 karakter").max(50),
  email: z.string().email("Format email tidak valid"),
  role: z.enum(["admin", "user"], { required_error: "Pilih role" }),
})

type FormValues = z.infer<typeof formSchema>

// 2. Komponen form
export function UserForm({ defaultValues, onSubmit }) {
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: defaultValues ?? {
      username: "",
      email: "",
      role: "user",
    },
  })

  async function handleSubmit(values: FormValues) {
    try {
      await onSubmit(values)
      toast.success("Data berhasil disimpan")
      form.reset()
    } catch (err) {
      toast.error("Gagal menyimpan data")
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="username"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Username</FormLabel>
              <FormControl>
                <Input placeholder="john_doe" {...field} data-testid="form-username-input" />
              </FormControl>
              <FormDescription>Nama unik Anda di sistem.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input type="email" placeholder="john@example.com" {...field} data-testid="form-email-input" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button
          type="submit"
          disabled={form.formState.isSubmitting}
          data-testid="form-submit-btn"
        >
          {form.formState.isSubmitting && (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          )}
          Simpan
        </Button>
      </form>
    </Form>
  )
}
```

---

## Input

```tsx
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

// Basic
<div className="grid w-full max-w-sm items-center gap-1.5">
  <Label htmlFor="email">Email</Label>
  <Input type="email" id="email" placeholder="Email" />
</div>

// Dengan icon (kiri)
<div className="relative">
  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
  <Input placeholder="Cari..." className="pl-9" />
</div>

// Disabled
<Input disabled placeholder="Tidak bisa diubah" />

// Error state (manual, tanpa Form component)
<Input className="border-destructive focus-visible:ring-destructive" />
```

---

## Textarea

```tsx
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"

<div className="grid w-full gap-1.5">
  <Label htmlFor="message">Pesan</Label>
  <Textarea
    id="message"
    placeholder="Tulis pesan Anda..."
    className="resize-none"
    rows={4}
  />
</div>
```

---

## Select

```tsx
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  SelectGroup,
  SelectLabel,
} from "@/components/ui/select"

// Basic
<Select>
  <SelectTrigger className="w-[180px]">
    <SelectValue placeholder="Pilih status" />
  </SelectTrigger>
  <SelectContent>
    <SelectItem value="active">Aktif</SelectItem>
    <SelectItem value="inactive">Tidak Aktif</SelectItem>
    <SelectItem value="pending">Pending</SelectItem>
  </SelectContent>
</Select>

// Dengan grup
<Select>
  <SelectTrigger>
    <SelectValue placeholder="Pilih departemen" />
  </SelectTrigger>
  <SelectContent>
    <SelectGroup>
      <SelectLabel>Engineering</SelectLabel>
      <SelectItem value="frontend">Frontend</SelectItem>
      <SelectItem value="backend">Backend</SelectItem>
    </SelectGroup>
    <SelectGroup>
      <SelectLabel>Non-Engineering</SelectLabel>
      <SelectItem value="design">Design</SelectItem>
      <SelectItem value="product">Product</SelectItem>
    </SelectGroup>
  </SelectContent>
</Select>

// Di dalam Form (RHF)
<FormField
  control={form.control}
  name="role"
  render={({ field }) => (
    <FormItem>
      <FormLabel>Role</FormLabel>
      <Select onValueChange={field.onChange} defaultValue={field.value}>
        <FormControl>
          <SelectTrigger>
            <SelectValue placeholder="Pilih role" />
          </SelectTrigger>
        </FormControl>
        <SelectContent>
          <SelectItem value="admin">Admin</SelectItem>
          <SelectItem value="user">User</SelectItem>
        </SelectContent>
      </Select>
      <FormMessage />
    </FormItem>
  )}
/>
```

---

## Checkbox

```tsx
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"

// Basic
<div className="flex items-center space-x-2">
  <Checkbox id="terms" />
  <Label htmlFor="terms">Saya setuju dengan syarat dan ketentuan</Label>
</div>

// Di dalam Form (RHF)
<FormField
  control={form.control}
  name="acceptTerms"
  render={({ field }) => (
    <FormItem className="flex flex-row items-start space-x-3 space-y-0">
      <FormControl>
        <Checkbox
          checked={field.value}
          onCheckedChange={field.onChange}
        />
      </FormControl>
      <div className="space-y-1 leading-none">
        <FormLabel>Setuju dengan syarat layanan</FormLabel>
        <FormDescription>
          Baca syarat layanan kami sebelum mendaftar.
        </FormDescription>
      </div>
      <FormMessage />
    </FormItem>
  )}
/>
```

---

## RadioGroup

```tsx
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"

<RadioGroup defaultValue="option-one">
  <div className="flex items-center space-x-2">
    <RadioGroupItem value="option-one" id="option-one" />
    <Label htmlFor="option-one">Opsi Satu</Label>
  </div>
  <div className="flex items-center space-x-2">
    <RadioGroupItem value="option-two" id="option-two" />
    <Label htmlFor="option-two">Opsi Dua</Label>
  </div>
</RadioGroup>
```

---

## Switch

```tsx
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"

<div className="flex items-center space-x-2">
  <Switch id="notifications" />
  <Label htmlFor="notifications">Aktifkan notifikasi</Label>
</div>

// Controlled
const [enabled, setEnabled] = useState(false)
<Switch checked={enabled} onCheckedChange={setEnabled} />
```

---

## DatePicker (Calendar + Popover)

```tsx
"use client"

import { useState } from "react"
import { format } from "date-fns"
import { id } from "date-fns/locale"
import { CalendarIcon } from "lucide-react"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

function DatePicker({ value, onChange }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className={cn(
            "w-[240px] justify-start text-left font-normal",
            !value && "text-muted-foreground"
          )}
        >
          <CalendarIcon className="mr-2 h-4 w-4" />
          {value ? format(value, "d MMMM yyyy", { locale: id }) : "Pilih tanggal"}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={value}
          onSelect={onChange}
          initialFocus
          locale={id}
        />
      </PopoverContent>
    </Popover>
  )
}
```

---

## Combobox (Searchable Select)

```tsx
"use client"

import { useState } from "react"
import { Check, ChevronsUpDown } from "lucide-react"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem } from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

const departments = [
  { value: "engineering", label: "Engineering" },
  { value: "design", label: "Design" },
  { value: "product", label: "Product" },
  { value: "marketing", label: "Marketing" },
]

function DepartmentCombobox({ value, onChange }) {
  const [open, setOpen] = useState(false)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-[200px] justify-between"
        >
          {value
            ? departments.find((d) => d.value === value)?.label
            : "Pilih departemen..."}
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[200px] p-0">
        <Command>
          <CommandInput placeholder="Cari departemen..." />
          <CommandEmpty>Departemen tidak ditemukan.</CommandEmpty>
          <CommandGroup>
            {departments.map((dept) => (
              <CommandItem
                key={dept.value}
                value={dept.value}
                onSelect={(currentValue) => {
                  onChange(currentValue === value ? "" : currentValue)
                  setOpen(false)
                }}
              >
                <Check
                  className={cn(
                    "mr-2 h-4 w-4",
                    value === dept.value ? "opacity-100" : "opacity-0"
                  )}
                />
                {dept.label}
              </CommandItem>
            ))}
          </CommandGroup>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
```
