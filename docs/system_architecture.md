# 🏗️ System Architecture: HajjTrack Ecosystem

Dokumen ini menjelaskan topologi tingkat tinggi, aliran data, dan tumpukan teknologi (technology stack) yang digunakan dalam HajjTrack Ecosystem. Arsitektur ini dirancang untuk **High Availability**, **Real-time Processing**, dan **Isolasi Multi-Tenant** untuk ribuan KBIH.

---

## 1. High-Level Architecture (Topologi Sistem)

HajjTrack mengadopsi pendekatan *Microservice-Ready Monolith* yang memungkinkan deployment murah di tahap MVP, namun sangat siap untuk di-scale secara horizontal saat trafik musim haji memuncak.

```mermaid
flowchart TD
    %% Clients
    subgraph Clients["📱 Client Layer"]
        M[Mobile App<br/>Flutter]
        W[Web Admin<br/>Next.js]
        I[IoT Devices<br/>Smartband BLE]
    end

    %% Gateway & Services
    subgraph Services["⚙️ Service Layer (FastAPI & Python)"]
        AG[API Gateway<br/>REST API]
        IB[IoT Bridge<br/>Worker Service]
    end

    %% Brokers & Cache
    subgraph Messaging["📡 Messaging & Realtime"]
        MQTT[Mosquitto<br/>MQTT Broker]
    end

    %% Database
    subgraph Storage["🗄️ Data Layer (Supabase)"]
        PG[(PostgreSQL<br/>Database)]
        RLS{Row Level<br/>Security}
    end

    %% Connections
    M <-->|HTTPS / REST| AG
    W <-->|HTTPS / REST| AG
    I -->|MQTT / BLE| MQTT
    
    AG -->|Publish| MQTT
    MQTT -->|Subscribe| IB
    
    AG <-->|SQL / PostgREST| RLS
    IB -->|SQL Insert| RLS
    W <-->|SQL / Real-time| RLS
    
    RLS --- PG
```

---

## 2. Alur Data (Data Flow)

### A. Alur Sinyal Darurat (SOS / Panic Button Flow)
Salah satu fitur paling kritis adalah kecepatan respons saat jamaah menekan tombol SOS. 

```mermaid
sequenceDiagram
    participant J as Jamaah (Mobile App)
    participant AG as API Gateway
    participant M as MQTT Broker
    participant IB as IoT Bridge
    participant DB as Supabase (PostgreSQL)
    participant CC as Command Center (Web Admin)

    J->>AG: POST /api/v1/iot/panic
    Note over J,AG: Payload: {device_id, jamaah_id, lat, lng}
    
    AG->>M: Publish to "hajjtrack/iot/panic"
    AG-->>J: Response 200 OK
    
    M->>IB: Terima Pesan MQTT
    
    IB->>DB: Insert into "incidents" table
    IB->>DB: Update "iot_devices" (is_panic=True)
    
    DB->>CC: Supabase Realtime Push (WebSocket)
    Note over DB,CC: Command Center UI langsung berkedip merah
```

### B. Isolasi Multi-Tenant (Row Level Security)
Karena aplikasi ini melayani banyak KBIH, keamanan data sangat penting. Kami menggunakan **PostgreSQL Row Level Security (RLS)** melalui Supabase.
- **Setiap entri data** (jamaah, incident, device) memiliki kolom `tenant_id`.
- Saat **Web Admin** melakukan request, mereka menyertakan JWT token yang mengandung `tenant_id` mereka.
- Level Database (RLS) secara otomatis akan **memblokir** KBIH A dari melihat data KBIH B, tanpa perlu menulis logika kompleks di level API.

---

## 3. Technology Stack Detail

| Layer | Teknologi | Alasan Pemilihan |
| :--- | :--- | :--- |
| **Mobile App** | **Flutter** | Satu *codebase* untuk Android & iOS. Sangat cepat dirender dan sangat bersahabat untuk HP berspesifikasi rendah (banyak digunakan jamaah lansia). |
| **Web Admin** | **Next.js (React) + TailwindCSS** | Digunakan oleh KBIH. Memungkinkan pembuatan *dashboard* dengan *data grid* yang padat secara efisien dan responsif. |
| **Backend API** | **FastAPI (Python)** | Arsitektur *Asynchronous*, sangat cepat untuk menangani ribuan koneksi konkuren, dan sangat mudah diintegrasikan dengan AI/Machine Learning ke depannya. |
| **IoT Handler** | **Python paho-mqtt** | Ringan dan tangguh untuk melakukan *subscribing* ke ribuan data telemetri suhu dan lokasi dari gelang pintar secara konstan. |
| **Database & Auth** | **Supabase (PostgreSQL)** | Menyediakan *out-of-the-box* Row Level Security (RLS), Autentikasi yang aman, dan fitur *Real-time subscriptions* (WebSocket). |
| **IoT Protocol** | **MQTT** | Jauh lebih hemat baterai dan *bandwidth* internet dibandingkan HTTP. Sangat cocok untuk kondisi sinyal tidak stabil di Arafah/Mina. |

---

## 4. Keamanan & Skalabilitas (Security & Scaling)

*   **Stateless Services:** API Gateway tidak menyimpan sesi (menggunakan JWT). Jika trafik naik, kita hanya perlu menduplikasi (*spin-up*) *container* API Gateway sebanyak yang diperlukan.
*   **Decoupled IoT:** Trafik data IoT (yang sangat masif karena *ping* lokasi setiap menit) ditangani oleh MQTT dan *IoT Bridge* yang terpisah dari API Gateway. Sehingga, beban IoT tidak akan membuat aplikasi Mobile menjadi lambat.
*   **Enkripsi Data:** Data NIK dan Token sesi disimpan dalam kondisi terenkripsi (Hash) di dalam *database*.
