---
name: typescript-guideline
description: Load skill ini saat menulis kode TypeScript. Berisi konvensi TypeScript strict mode, type system, null handling, async/await, destructuring, immutability, error handling, dan naming conventions. Naming conventions ada di skill coding-standards.
---

# Konvensi dan Best Practice TypeScript

## Whitespace

Gunakan spasi untuk indentasi, jangan pernah gunakan tab. Gunakan 2 spasi per level indentasi secara konsisten. Maksimal **80 karakter** per baris (pengecualian: URL panjang, import paths).

Gunakan semicolon untuk mengakhiri semua statement. Meskipun ASI menangani sebagian besar kasus, semicolon eksplisit mencegah bug yang sulit terdeteksi.

Selalu gunakan kurung kurawal pada blok control flow (`if`, `else`, `for`, `while`), meskipun hanya satu baris.

```typescript
// Good
if (someBoolean) {
  return;
}

// Bad
if (someBoolean) return;
```

Letakkan blok control flow di baris terpisah. Jangan pernah menulis if statement dalam satu baris.

Pisahkan method yang berdekatan dalam class dengan satu baris kosong untuk keterbacaan.

Gunakan whitespace secara liberal: spasi setelah keyword (`if`, `for`, `while`), setelah koma, dan di sekitar operator biner (`+`, `-`, `*`, `/`, `=`).

```typescript
// Good
for (let i = 0; i < 10; i++) {
  callFunction(arg1, i / 10 + 20);
}

// Bad
for(let i=0;i<10;i++){
  callFunction(arg1,i/10+20)
}
```

Jangan gunakan string continuation dengan backslash. Gabungkan dengan `+` atau gunakan template literal sebagai gantinya.

```typescript
// Good
const str = "A very long string" +
    "crossing multiple lines.";

// Bad
const str = "A very long string\
    crossing multiple lines.";
```

## Variable dan Deklarasi

Jangan pernah gunakan `var`. Gunakan `const` atau `let` saja. `var` memiliki scoping yang tidak terduga dan menyebabkan bug.

Utamakan `const` daripada `let` jika nilai tidak di-reassign. Ini menandakan immutability kepada pembaca kode.

Gunakan `readonly` pada class property jika nilainya tidak boleh berubah setelah inisialisasi.

Tandai class property dan method sebagai `private` (atau `protected`) jika tidak digunakan di luar class.

Hilangkan type annotation jika tipe sudah jelas dari nilai inisialisasi.

```typescript
// Good
const count = 3;
const active = true;

// Bad — redundant type annotations
const count: number = 3;
const active: boolean = true;
```

Jangan pernah melakukan assignment di dalam ekspresi kondisional. Pisahkan assignment dan kondisi menjadi statement terpisah.

```typescript
// Good
storedValue = value;
if (storedValue) { /* ... */ }

// Bad
if (storedValue = value) { /* ... */ }
```

## Type System

Jangan pernah gunakan `any`. Gunakan `unknown` jika tipe tidak diketahui. `any` menonaktifkan type checking sepenuhnya.

Hindari `as` type assertion. Gunakan type guard (`instanceof`, `typeof`, discriminated union) untuk narrowing type sebagai gantinya.

```typescript
// Good
if (thing instanceof SubType) {
  thing.doThing();
}

// Bad
(thing as SubType).doThing();
```

Pengecualian: `as const` assertion diperbolehkan untuk object literal yang immutable.

Hindari non-null assertion (`!`). Gunakan optional chaining (`?.`), nullish check, atau type guard sebagai gantinya.

```typescript
// Good
thing?.callFunction();
if (thing !== undefined) {
  thing.callFunction();
}

// Bad
thing!.callFunction();
```

Jangan gunakan wrapper type `Number`, `Boolean`, `String`, `Object` sebagai type annotation. Gunakan bentuk primitif `number`, `boolean`, `string`, `object`.

```typescript
// Good
const n: number = 3;
function check(s: string): boolean { /* ... */ }

// Bad
const n: Number = 3;
function check(s: String): Boolean { /* ... */ }
```

Jangan gunakan `{}` sebagai type. Gunakan `unknown` untuk tipe yang tidak diketahui, `Record<string, unknown>` untuk dictionary, atau `object` untuk tipe non-primitif.

Gunakan `interface` untuk object shape yang mungkin di-extend, bukan `type`. Gunakan `type` untuk union, intersection, mapped type, dan alias untuk primitif atau tuple.

```typescript
// Good — extendable object shape
interface UserProfile {
  name: string;
  email: string;
}

// Good — union type
type Status = "active" | "inactive" | "pending";

// Good — intersection
type AdminUser = UserProfile & { role: "admin" };
```

Gunakan `enum` secara hemat. Utamakan string literal union type untuk kumpulan nilai sederhana. Gunakan `const enum` jika butuh enum untuk performa, tapi perhatikan batasan transpilasi. Numeric enum rapuh dan sebaiknya dihindari.

```typescript
// Preferred — string literal union
type Direction = "north" | "south" | "east" | "west";

// Acceptable — string enum when you need runtime object
enum HttpMethod {
  GET = "GET",
  POST = "POST",
  PUT = "PUT",
  DELETE = "DELETE",
}
```

Gunakan generic untuk membuat abstraksi yang reusable dan type-safe. Selalu beri nama deskriptif pada generic parameter jika tujuannya tidak jelas dari konteks.

```typescript
// Good — clear constraint
function getProperty<TObj, TKey extends keyof TObj>(obj: TObj, key: TKey): TObj[TKey] {
  return obj[key];
}

// Acceptable — single-letter for simple cases
function identity<T>(value: T): T {
  return value;
}
```

Hindari generic type yang terlalu kompleks karena mengurangi keterbacaan. Jika generic type membutuhkan lebih dari 3 type parameter, pertimbangkan untuk menyederhanakan atau memecahnya.

Untuk array sederhana gunakan `T[]` dan `readonly T[]`. Gunakan `Array<T>` hanya jika tipe elemennya adalah compound type (contoh: `Array<string | number>`).

```typescript
// Good
let names: string[];
let matrix: number[][];
let mixed: Array<string | number>;

// Bad
let names: Array<string>;
let matrix: Array<Array<number>>;
let mixed: (string | number)[];
```

## Equality dan Perbandingan

Gunakan `===` dan `!==` secara konsisten. Gunakan `??` (nullish coalescing) untuk handle null/undefined, bukan `==`.

Gunakan `??` daripada `||` untuk nilai default. `||` menganggap `0`, `""`, dan `false` sebagai falsy; `??` hanya terpicu pada `null`/`undefined`.

```typescript
// Good
return value ?? 5;

// Bad — value of 0 would incorrectly return 5
return value || 5;
```

Jangan bandingkan boolean dengan `true` atau `false`. Gunakan boolean secara langsung.

```typescript
// Good
if (isActive && !isDeleted) { /* ... */ }

// Bad
if (isActive === true && isDeleted === false) { /* ... */ }
```

## Control Flow

Selalu sertakan case `default` dalam `switch` statement, meskipun hanya untuk log warning atau throw.

```typescript
switch (action) {
  case "save":
    save();
    break;
  case "delete":
    remove();
    break;
  default:
    console.warn("Unhandled action:", action);
    break;
}
```

Jangan tulis fallthrough case yang non-trivial. Hanya perbolehkan fallthrough jika sebuah case tidak memiliki statement (pengelompokan case). Selalu akhiri case yang tidak kosong dengan `break`.

Utamakan `for...of` daripada `for...in` saat iterasi array. `for...in` iterasi atas key (indeks sebagai string), yang jarang diinginkan.

Utamakan `forEach()`, `map()`, `filter()`, dan `reduce()` daripada loop `for` manual untuk pemrosesan array.

```typescript
// Good
const doubled = items.map(item => item * 2);
const evens = items.filter(item => item % 2 === 0);
const total = items.reduce((acc, val) => acc + val, 0);

// Bad
const doubled = [];
for (let i = 0; i < items.length; i++) {
  doubled.push(items[i] * 2);
}
```

## String

Gunakan template literal hanya saat melakukan interpolasi nilai. Gunakan tanda kutip biasa untuk string tanpa interpolasi.

```typescript
// Good
const msg = `Hello, ${name}!`;
const label = "No interpolation here";

// Bad
const label = `No interpolation here`;
```

Minimalisir karakter escape dengan memilih gaya kutip yang tepat. Gunakan kutip ganda jika string mengandung apostrof, dan kutip tunggal jika mengandung kutip ganda.

```typescript
// Good
const a = 'This string "has quotes"';
const b = "It's a good string";

// Bad
const a = "This string \"has quotes\"";
const b = 'It\'s a good string';
```

## Function dan Method

Gunakan arrow function saat meng-assign function ke variable atau passing callback. Jangan gunakan ekspresi `function`.

```typescript
// Good
const transform = (x: number) => x * 2;

// Bad
const transform = function(x: number) { return x * 2; };
```

Jangan assign arrow function sebagai class member property. Definisikan sebagai method biasa.

```typescript
// Good
class Processor {
  process(data: string) { /* ... */ }
}

// Bad
class Processor {
  process = (data: string) => { /* ... */ };
}
```

Gunakan parameter property di constructor untuk mengurangi boilerplate.

```typescript
// Good
class Service {
  constructor(private name: string, readonly id: number) {}
}

// Bad
class Service {
  private name: string;
  readonly id: number;
  constructor(name: string, id: number) {
    this.name = name;
    this.id = id;
  }
}
```

Gunakan `override` pada method yang meng-override method base class. Ini menangkap kesalahan penulisan saat compile time.

Kembalikan tuple daripada pair object saat mengembalikan dua nilai. Gunakan destructuring di sisi pemanggilan.

```typescript
// Good
function split(s: string): [string, string] { /* ... */ }
const [left, right] = split("hello");

// Bad
function split(s: string): { first: string; second: string } { /* ... */ }
```

## Penanganan Null

Utamakan `undefined` daripada `null` untuk merepresentasikan nilai yang tidak ada. `undefined` adalah yang dikembalikan TypeScript untuk indeks array yang belum di-set, key Map yang tidak ada, dan optional parameter yang dihilangkan.

Gunakan `null` hanya jika perlu membedakan antara "belum di-set" (`undefined`) dan "sengaja di-set kosong" (`null`).

Gunakan optional chaining (`?.`) dan nullish coalescing (`??`) untuk menangani nilai yang mungkin undefined secara ringkas.

## Destructuring

Gunakan destructuring untuk akses object dan array saat mengekstrak beberapa property atau elemen.

```typescript
// Good
const { name, email } = user;
const [first, ...rest] = items;

// Bad
const name = user.name;
const email = user.email;
const first = items[0];
const rest = items.slice(1);
```

Gunakan destructuring di parameter function jika function hanya membutuhkan property tertentu dari sebuah object.

Berikan nilai default dalam destructuring jika property mungkin undefined: `const { timeout = 3000, retries = 3 } = options;`

## Array dan Collection

Jangan gunakan `new Array()`. Gunakan array literal atau `Array.from()`.

```typescript
// Good
const items = [1, 2, 3];
const filled = Array.from({ length: 5 }, () => 0);

// Bad
const items = new Array(1, 2, 3);
```

Utamakan `Map<K, V>` daripada plain object atau `Record<K, V>` untuk key-value mapping. Map menyediakan `has()`, `size`, iterasi sesuai urutan penyisipan, dan mendukung tipe key apapun.

Gunakan spread operator `...` untuk menggabungkan array dan object. Hindari `Array.concat()` dan `Object.assign()`.

```typescript
// Good
const merged = [...arr1, ...arr2];
const config = { ...defaults, ...overrides };

// Bad
const merged = arr1.concat(arr2);
const config = Object.assign({}, defaults, overrides);
```

Hindari `Object.keys()`, `Object.values()`, `Object.entries()`, dan `Object.prototype.hasOwnProperty()`. Ini tidak strongly typed dan dapat menyebabkan runtime error.

## Konvensi Penamaan

Lihat skill `coding-standards` untuk naming conventions lengkap (JS/TS). Aturan tambahan khusus TypeScript:

- Jangan awali member private dengan `_` — gunakan keyword `private` sebagai gantinya
- Hanya gunakan karakter alfanumerik ASCII 7-bit dan `_` dalam identifier. Jangan gunakan `$` atau karakter Unicode

## Modul dan Export

Hanya export yang benar-benar di-import di tempat lain. Secara default jangan export sampai diperlukan.

Gunakan named export secara eksklusif. Jangan gunakan `default` export.

Utamakan destructured import daripada namespace import.

```typescript
// Good
import { Component, PropTypes } from "some-lib";

// Avoid
import * as lib from "some-lib";
```

## Organisasi File

Letakkan semua statement `import` di bagian atas file. Jaga agar terurut secara alfabet dan hapus import yang tidak digunakan.

Atur isi file dengan urutan berikut:
1. Import
2. Definisi type/interface
3. Konstanta dan variable level modul
4. Class dan function

Atur member class dengan urutan berikut:
1. Static property dan method
2. Instance property
3. Constructor
4. Instance method

Pisahkan class/komponen yang tidak berhubungan ke file terpisah. Hindari file yang terlalu panjang.

## Komentar dan Dokumentasi

Tulis komentar TSDoc pada public function, class, dan variable penting menggunakan blok `/** ... */`.

```typescript
/**
 * Calculates the total price including tax.
 * @param basePrice - Price before tax
 * @param taxRate - Tax rate as a decimal (e.g., 0.1 for 10%)
 * @returns Total price after tax
 */
function calculateTotal(basePrice: number, taxRate: number): number {
  return basePrice * (1 + taxRate);
}
```

Gunakan komentar baris `//` untuk catatan implementasi inline. Utamakan beberapa baris `//` daripada komentar blok `/* */` di dalam body function.

Komentari "mengapa", bukan "apa". Gunakan nama yang deskriptif agar kode menjadi self-documenting untuk bagian "apa".

## Penanganan Error

Selalu tangani error secara eksplisit. Jangan pernah menelan exception secara diam-diam dengan blok `catch` kosong.

```typescript
// Good
try {
  await fetchData();
} catch (error: unknown) {
  if (error instanceof HttpError) {
    logger.error("HTTP failure:", error.status);
  } else {
    logger.error("Unexpected error:", error);
  }
}

// Bad
try {
  await fetchData();
} catch (e) {
  // silently ignored
}
```

Beri tipe `unknown` pada variable di clause `catch`, bukan `any`. Lakukan narrowing tipe error dengan `instanceof` atau type guard sebelum mengakses property.

Utamakan throw object `Error` (atau subclass-nya) daripada string atau plain object. Ini memastikan stack trace tersedia.

```typescript
// Good
throw new Error("Invalid configuration");

// Bad
throw "Invalid configuration";
throw { message: "Invalid configuration" };
```

Gunakan custom error class untuk error spesifik domain yang perlu ditangkap dan ditangani secara berbeda.

## Async/Await

Utamakan `async`/`await` daripada Promise chain mentah (`.then()`, `.catch()`). Ini menghasilkan kode yang lebih mudah dibaca dan terlihat sekuensial.

```typescript
// Good
const data = await fetchData(id);

// Bad — unnecessarily nested
fetchData(id).then(data => { /* ... */ });
```

Selalu `await` promise di dalam blok `try`/`catch` untuk menangkap async error dengan benar.

Jangan gunakan `async` pada function yang tidak melakukan `await` apapun. Ini menambah overhead yang tidak perlu karena membungkus return dalam Promise.

Gunakan `Promise.all()` untuk operasi concurrent yang independen. Gunakan `Promise.allSettled()` jika perlu hasil dari semua promise meskipun sebagian gagal.

```typescript
// Good — concurrent independent requests
const [users, posts] = await Promise.all([
  fetchUsers(),
  fetchPosts(),
]);
```

Hindari floating (unhandled) promise. Setiap promise harus di-`await`, di-return, atau ditangani secara eksplisit dengan `.catch()`.

## Immutability

Utamakan pola data immutable. Gunakan `const`, `readonly`, `Readonly<T>`, dan `readonly T[]` untuk mencegah mutasi yang tidak disengaja.

Hindari memutasi argumen function. Kembalikan object/array baru daripada memodifikasi input secara langsung.

```typescript
// Good — returns new array
function process(items: readonly string[]): string[] {
  return items.map(item => item.toUpperCase());
}

// Bad — mutates input
function process(items: string[]): void {
  items.sort();
}
```

Gunakan `Object.freeze()` untuk object konstanta level modul, tapi perhatikan bahwa ini hanya menerapkan shallow freeze.

## Best Practice Umum

Hindari kode yang terlalu pintar atau membingungkan. Tulis kode yang lugas dan mudah dibaca. Jika sesuatu harus menggunakan trik tertentu, tambahkan komentar yang menjelaskan apa dan mengapa.

Jangan gunakan `bind()` untuk event handler. Gunakan arrow function sebagai gantinya, yang mempertahankan konteks `this` dan memungkinkan type checking yang benar pada parameter callback.

```typescript
// Good
emitter.on("data", (event) => this.handleData(event));

// Bad
emitter.on("data", this.handleData.bind(this));
```

Jaga function tetap kecil dan fokus pada satu tanggung jawab. Jika function melebihi ~30 baris, pertimbangkan untuk memecahnya.

Utamakan early return untuk mengurangi nesting. Guard clause di awal function menyederhanakan logika utama.

```typescript
// Good
function process(input: string | undefined): string {
  if (!input) {
    return "";
  }
  return input.trim().toLowerCase();
}

// Bad
function process(input: string | undefined): string {
  if (input) {
    return input.trim().toLowerCase();
  } else {
    return "";
  }
}
```

Hindari magic number dan string. Ekstrak ke dalam named constant.

```typescript
// Good
const MAX_LOGIN_ATTEMPTS = 5;
if (attempts >= MAX_LOGIN_ATTEMPTS) { /* ... */ }

// Bad
if (attempts >= 5) { /* ... */ }
```

Jangan tinggalkan pemanggilan `console.log()` di kode production. Gunakan utilitas logging yang tepat atau hapus statement debug sebelum merge.
