---
name: supabase-patterns
description: Supabase untuk Next.js — setup @supabase/ssr, createServerClient vs createBrowserClient, TypeScript type generation, CRUD (select/insert/update/delete), filters, joins, pagination, realtime channel, auth, storage, RLS policy, dan error handling. Load saat project Next.js menggunakan Supabase sebagai database/backend.
---

# Supabase Patterns — Next.js

## Setup & Dependencies

```bash
npm install @supabase/supabase-js @supabase/ssr
```

```env
# .env.local
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...   # hanya untuk server-side admin operations
```

---

## Client Utilities

```typescript
// lib/supabase/client.ts — untuk Client Components
import { createBrowserClient } from '@supabase/ssr';
import type { Database } from './types';

export function createClient() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
```

```typescript
// lib/supabase/server.ts — untuk Server Components, Server Actions, Route Handlers
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import type { Database } from './types';

export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return cookieStore.getAll(); },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {} // boleh diabaikan di Server Components
        },
      },
    },
  );
}
```

```typescript
// lib/supabase/admin.ts — untuk admin operations (bypass RLS)
// HANYA pakai di server-side yang trusted (Route Handlers, Server Actions)
import { createClient } from '@supabase/supabase-js';
import type { Database } from './types';

export const supabaseAdmin = createClient<Database>(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } },
);
```

---

## TypeScript Types

```bash
# Generate types dari Supabase schema
npx supabase gen types typescript --project-id <project-id> > lib/supabase/types.ts

# Atau jika pakai Supabase CLI lokal
npx supabase gen types typescript --local > lib/supabase/types.ts
```

```typescript
// lib/supabase/types.ts (contoh hasil generate — jangan tulis manual)
export type Database = {
  public: {
    Tables: {
      subscriptions: {
        Row: {
          id: string;
          tool_name: string;
          department: string;
          renewal_date: string;
          monthly_cost: number;
          status: 'active' | 'expiring_soon' | 'expired' | 'cancelled';
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['subscriptions']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['subscriptions']['Insert']>;
      };
    };
    Enums: {
      subscription_status: 'active' | 'expiring_soon' | 'expired' | 'cancelled';
    };
  };
};

// Shorthand types — buat di lib/types.ts
import type { Database } from './supabase/types';
export type Subscription = Database['public']['Tables']['subscriptions']['Row'];
export type SubscriptionInsert = Database['public']['Tables']['subscriptions']['Insert'];
export type SubscriptionUpdate = Database['public']['Tables']['subscriptions']['Update'];
```

---

## CRUD Operations

### SELECT

```typescript
// Server Component — ambil semua data
const supabase = await createClient();

const { data, error } = await supabase
  .from('subscriptions')
  .select('*')
  .order('renewal_date', { ascending: true });

if (error) throw new Error(error.message);

// Select kolom tertentu (lebih efisien)
const { data } = await supabase
  .from('subscriptions')
  .select('id, tool_name, status, renewal_date');

// Select dengan join (PostgREST syntax)
const { data } = await supabase
  .from('subscriptions')
  .select(`
    *,
    departments (
      id,
      name,
      manager
    )
  `);

// Select satu row
const { data } = await supabase
  .from('subscriptions')
  .select('*')
  .eq('id', id)
  .single();   // throws jika tidak ditemukan / lebih dari 1 row

// maybeSingle — tidak throw jika tidak ditemukan (return null)
const { data } = await supabase
  .from('subscriptions')
  .select('*')
  .eq('id', id)
  .maybeSingle();
```

### INSERT

```typescript
// Insert satu row
const { data, error } = await supabase
  .from('subscriptions')
  .insert({
    tool_name: 'Slack',
    department: 'Engineering',
    renewal_date: '2025-03-01',
    monthly_cost: 12.50,
    status: 'active',
  })
  .select()    // return row yang baru dibuat
  .single();

// Insert banyak rows
const { data, error } = await supabase
  .from('subscriptions')
  .insert([
    { tool_name: 'Slack', department: 'Engineering', ... },
    { tool_name: 'Notion', department: 'Product', ... },
  ])
  .select();
```

### UPDATE

```typescript
// Update berdasarkan id
const { data, error } = await supabase
  .from('subscriptions')
  .update({ status: 'expired', notes: 'Auto-expired' })
  .eq('id', id)
  .select()
  .single();

// Upsert (insert jika tidak ada, update jika ada)
const { data, error } = await supabase
  .from('subscriptions')
  .upsert({ id: existingId, tool_name: 'Slack Updated', ... })
  .select()
  .single();
```

### DELETE

```typescript
// Delete berdasarkan id
const { error } = await supabase
  .from('subscriptions')
  .delete()
  .eq('id', id);

// Delete dengan return data
const { data, error } = await supabase
  .from('subscriptions')
  .delete()
  .eq('id', id)
  .select()
  .single();
```

---

## Filters & Query Builders

```typescript
// Comparison
.eq('status', 'active')          // =
.neq('status', 'cancelled')      // !=
.gt('monthly_cost', 10)          // >
.gte('monthly_cost', 10)         // >=
.lt('renewal_date', '2025-01-01') // <
.lte('renewal_date', '2025-01-01') // <=

// Pattern matching (case-insensitive)
.ilike('tool_name', '%slack%')

// Array / IN
.in('status', ['active', 'expiring_soon'])

// Range
.gte('renewal_date', startDate).lte('renewal_date', endDate)

// Null check
.is('notes', null)
.not('notes', 'is', null)

// OR condition
.or('tool_name.ilike.%slack%,department.ilike.%engineering%')

// Sorting
.order('renewal_date', { ascending: true })
.order('monthly_cost', { ascending: false })

// Pagination
.range(0, 9)     // offset 0 → 9 (10 rows per page)
.limit(10)

// Count
const { count } = await supabase
  .from('subscriptions')
  .select('*', { count: 'exact', head: true })  // head: true = tidak ambil data
  .eq('status', 'active');
```

---

## Server Actions (CRUD dari form)

```typescript
// app/subscriptions/actions.ts
'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

const SubscriptionSchema = z.object({
  tool_name: z.string().min(1, 'Nama tool wajib diisi'),
  department: z.string().min(1, 'Departemen wajib diisi'),
  renewal_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal tidak valid'),
  monthly_cost: z.number().min(0, 'Biaya tidak boleh negatif'),
  status: z.enum(['active', 'expiring_soon', 'expired', 'cancelled']),
  notes: z.string().optional().nullable(),
});

export async function createSubscription(formData: FormData) {
  const parsed = SubscriptionSchema.safeParse({
    tool_name: formData.get('tool_name'),
    department: formData.get('department'),
    renewal_date: formData.get('renewal_date'),
    monthly_cost: Number(formData.get('monthly_cost')),
    status: formData.get('status'),
    notes: formData.get('notes') || null,
  });

  if (!parsed.success) {
    return { success: false, error: parsed.error.flatten().fieldErrors };
  }

  const supabase = await createClient();
  const { error } = await supabase.from('subscriptions').insert(parsed.data);

  if (error) return { success: false, error: error.message };

  revalidatePath('/subscriptions');
  revalidatePath('/dashboard');
  return { success: true };
}

export async function updateSubscription(id: string, formData: FormData) {
  const parsed = SubscriptionSchema.partial().safeParse({ ... });
  if (!parsed.success) return { success: false, error: parsed.error.flatten().fieldErrors };

  const supabase = await createClient();
  const { error } = await supabase
    .from('subscriptions')
    .update(parsed.data)
    .eq('id', id);

  if (error) return { success: false, error: error.message };

  revalidatePath('/subscriptions');
  return { success: true };
}

export async function deleteSubscription(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from('subscriptions').delete().eq('id', id);

  if (error) return { success: false, error: error.message };

  revalidatePath('/subscriptions');
  return { success: true };
}
```

---

## Route Handlers (API)

```typescript
// app/api/subscriptions/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { searchParams } = new URL(request.url);
  const status = searchParams.get('status');

  let query = supabase.from('subscriptions').select('*').order('renewal_date');
  if (status) query = query.eq('status', status);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ data });
}

// app/api/subscriptions/[id]/route.ts
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('subscriptions')
    .update(body)
    .eq('id', id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ data });
}
```

---

## Realtime

```typescript
// Client Component — subscribe ke perubahan tabel
'use client';

import { useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';

export function useRealtimeSubscriptions(onUpdate: () => void) {
  useEffect(() => {
    const supabase = createClient();

    const channel = supabase
      .channel('subscriptions-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'subscriptions' },
        (payload) => {
          console.log('Change received:', payload);
          onUpdate();   // refresh data
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [onUpdate]);
}

// Pakai di komponen
export function SubscriptionList() {
  const { data, refetch } = useQuery({ queryKey: ['subscriptions'], queryFn: fetchSubscriptions });
  useRealtimeSubscriptions(refetch);
  return ...;
}
```

---

## Storage

```typescript
// Upload file
const supabase = createClient();

const file = formData.get('avatar') as File;
const fileName = `${userId}/${Date.now()}-${file.name}`;

const { data, error } = await supabase.storage
  .from('avatars')   // nama bucket
  .upload(fileName, file, {
    cacheControl: '3600',
    upsert: true,    // overwrite jika sudah ada
  });

if (error) throw new Error(error.message);

// Dapatkan public URL
const { data: { publicUrl } } = supabase.storage
  .from('avatars')
  .getPublicUrl(fileName);

// Download file
const { data: fileData, error } = await supabase.storage
  .from('documents')
  .download('path/to/file.pdf');

// Delete file
const { error } = await supabase.storage
  .from('avatars')
  .remove([fileName]);

// List files
const { data: files } = await supabase.storage
  .from('avatars')
  .list(userId, { limit: 20, offset: 0 });
```

---

## Auth (untuk Admin Web)

```typescript
// Sign in dengan email + password
const { data, error } = await supabase.auth.signInWithPassword({
  email: 'admin@example.com',
  password: 'secret',
});

// Sign up
const { data, error } = await supabase.auth.signUp({
  email: 'user@example.com',
  password: 'secret',
  options: {
    data: { full_name: 'John Doe' },  // user metadata
  },
});

// Sign out
await supabase.auth.signOut();

// Get current session (Server Component)
const supabase = await createClient();
const { data: { user } } = await supabase.auth.getUser();
if (!user) redirect('/login');

// Get current session (Client Component)
const { data: { session } } = await supabase.auth.getSession();

// Middleware/Proxy — cek auth di setiap request
// proxy.ts
import { createServerClient } from '@supabase/ssr';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return request.cookies.getAll(); },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    },
  );

  const { data: { user } } = await supabase.auth.getUser();

  // Proteksi semua route di bawah /dashboard
  if (!user && request.nextUrl.pathname.startsWith('/dashboard')) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
```

---

## Row Level Security (RLS)

```sql
-- Enable RLS
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;

-- Izinkan anon read (untuk internal tool tanpa auth)
CREATE POLICY "anon_read" ON subscriptions
  FOR SELECT TO anon USING (true);

-- Izinkan authenticated user CRUD pada data sendiri
CREATE POLICY "auth_insert" ON subscriptions
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "auth_update" ON subscriptions
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "auth_delete" ON subscriptions
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- Admin bypass semua RLS (gunakan service_role key)
-- service_role key otomatis bypass RLS
```

---

## Error Handling Pattern

```typescript
// lib/supabase/errors.ts
export class SupabaseError extends Error {
  constructor(
    message: string,
    public code?: string,
    public details?: string,
  ) {
    super(message);
    this.name = 'SupabaseError';
  }
}

export function handleSupabaseError(error: { message: string; code?: string; details?: string }) {
  const message = getReadableMessage(error.code, error.message);
  throw new SupabaseError(message, error.code, error.details);
}

function getReadableMessage(code?: string, fallback?: string): string {
  const messages: Record<string, string> = {
    '23505': 'Data sudah ada (duplikat).',
    '23503': 'Data referensi tidak ditemukan.',
    '42501': 'Anda tidak punya izin untuk operasi ini.',
    'PGRST116': 'Data tidak ditemukan.',
  };
  return messages[code ?? ''] ?? fallback ?? 'Terjadi kesalahan pada server.';
}

// Pakai
const { data, error } = await supabase.from('subscriptions').select('*');
if (error) handleSupabaseError(error);
```

---

## Database Schema Pattern

```sql
-- Tabel dengan timestamps otomatis
CREATE TABLE subscriptions (
  id           UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  tool_name    TEXT NOT NULL,
  department   TEXT NOT NULL,
  renewal_date DATE NOT NULL,
  monthly_cost NUMERIC(12, 2) NOT NULL DEFAULT 0,
  status       subscription_status NOT NULL DEFAULT 'active',
  notes        TEXT,
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  updated_at   TIMESTAMPTZ DEFAULT NOW()
);

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_updated_at
  BEFORE UPDATE ON subscriptions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Index untuk query umum
CREATE INDEX idx_subscriptions_status ON subscriptions(status);
CREATE INDEX idx_subscriptions_renewal_date ON subscriptions(renewal_date);
CREATE INDEX idx_subscriptions_department ON subscriptions(department);
```
