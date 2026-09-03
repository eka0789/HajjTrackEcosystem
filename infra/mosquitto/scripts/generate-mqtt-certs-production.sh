#!/bin/bash
# ==========================================
# Generate MQTT Certificates untuk PRODUCTION (SAN-aware)
# Dipakai di VM Oracle / host produksi agar sertifikat server cocok untuk:
#   - koneksi internal Docker  -> DNS:mqtt-broker
#   - koneksi publik          -> IP:public_ip ATAU DNS:domain
#
# Pemakaian:
#   ./generate-mqtt-certs-production.sh [IP_ATAU_DOMAIN_PUBLIK]
# Contoh:
#   ./generate-mqtt-certs-production.sh 123.123.123.123
#   ./generate-mqtt-certs-production.sh mqtt.hajjtrack.id
#   ./generate-mqtt-certs-production.sh          # otomatis deteksi IP publik
# ==========================================
set -euo pipefail

CERTS_DIR="../certs"
DAYS_VALID=825
PUBLIC_HOST="${1:-}"

# Deteksi IP publik bila argumen kosong
if [ -z "$PUBLIC_HOST" ]; then
  echo "ℹ️  Argumen kosong, mencoba deteksi IP publik otomatis..."
  PUBLIC_HOST="$(curl -s --max-time 8 https://api.ipify.org || true)"
fi

# Susun Subject Alternative Name
SAN="DNS:mqtt-broker,DNS:localhost,IP:127.0.0.1"
if [ -n "$PUBLIC_HOST" ]; then
  if [[ "$PUBLIC_HOST" =~ ^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
    SAN="$SAN,IP:$PUBLIC_HOST"
    echo "🌐 Host publik terdeteksi sebagai IP: $PUBLIC_HOST"
  else
    SAN="$SAN,DNS:$PUBLIC_HOST"
    echo "🌐 Host publik terdeteksi sebagai domain: $PUBLIC_HOST"
  fi
fi
echo "🔑 Subject Alternative Name (SAN): $SAN"

mkdir -p "$CERTS_DIR"
cd "$CERTS_DIR"

# --- CA (Certificate Authority) ---
echo "📄 Membuat CA..."
openssl req -new -x509 -days "$DAYS_VALID" -extensions v3_ca \
  -keyout ca.key -out ca.crt \
  -subj "/C=ID/ST=Jakarta/L=Jakarta/O=HajjTrack/OU=IT/CN=HajjTrack-CA"

# --- Server Certificate (untuk broker) ---
echo "📄 Membuat Server Certificate..."
openssl genrsa -out server.key 2048
openssl req -new -key server.key -out server.csr \
  -subj "/C=ID/ST=Jakarta/L=Jakarta/O=HajjTrack/OU=IT/CN=broker.hajjtrack"

# Sign dengan SAN supaya hostname mqtt-broker (internal) & IP/domain (publik) valid
openssl x509 -req -in server.csr -CA ca.crt -CAkey ca.key -CAcreateserial \
  -out server.crt -days "$DAYS_VALID" \
  -extfile <(printf "subjectAltName = %s\n" "$SAN")

# --- Client Certificate (opsional, untuk mutual TLS di masa depan) ---
echo "📄 Membuat Client Certificate (opsional)..."
openssl genrsa -out client.key 2048
openssl req -new -key client.key -out client.csr \
  -subj "/C=ID/ST=Jakarta/L=Jakarta/O=HajjTrack/OU=IT/CN=client.hajjtrack"
openssl x509 -req -in client.csr -CA ca.crt -CAkey ca.key -CAcreateserial \
  -out client.crt -days "$DAYS_VALID" \
  -extfile <(printf "extendedKeyUsage = clientAuth\n")

# Bersihkan file sementara
rm -f *.csr *.srl

# Atur permission
chmod 600 *.key
chmod 644 *.crt

echo ""
echo "✅ Sertifikat berhasil dibuat di $CERTS_DIR"
ls -l
echo ""
echo "⚠️  Verifikasi SAN server certificate:"
openssl x509 -in server.crt -noout -ext subjectAltName
