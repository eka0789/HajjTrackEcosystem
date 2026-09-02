#!/bin/bash

# ==========================================
# Generate Self-Signed Certificates for MQTT Broker
# For production, replace with certificates from a trusted CA
# ==========================================

set -e

CERTS_DIR="../certs"
DAYS_VALID=365

echo "🔐 Generating MQTT TLS/SSL Certificates..."

mkdir -p "$CERTS_DIR"
cd "$CERTS_DIR"

# Generate CA (Certificate Authority)
echo "📄 Generating CA..."
openssl req -new -x509 -days $DAYS_VALID -extensions v3_ca -keyout ca.key -out ca.crt \
  -subj "/C=ID/ST=Jakarta/L=Jakarta/O=HajjTrack/OU=IT/CN=HajjTrack-CA"

# Generate Server Key and CSR
echo "📄 Generating Server Certificate..."
openssl genrsa -out server.key 2048
openssl req -new -key server.key -out server.csr \
  -subj "/C=ID/ST=Jakarta/L=Jakarta/O=HajjTrack/OU=IT/CN=mqtt.hajjtrack.local"

# Sign Server Certificate with CA
openssl x509 -req -in server.csr -CA ca.crt -CAkey ca.key -CAcreateserial \
  -out server.crt -days $DAYS_VALID

# Generate Client Certificate (optional, for mutual TLS)
echo "📄 Generating Client Certificate..."
openssl genrsa -out client.key 2048
openssl req -new -key client.key -out client.csr \
  -subj "/C=ID/ST=Jakarta/L=Jakarta/O=HajjTrack/OU=IT/CN=client.hajjtrack.local"

openssl x509 -req -in client.csr -CA ca.crt -CAkey ca.key -CAcreateserial \
  -out client.crt -days $DAYS_VALID

# Cleanup CSR files
rm -f *.csr *.srl

# Set permissions
chmod 600 *.key
chmod 644 *.crt

echo "✅ Certificates generated successfully in $CERTS_DIR"
echo ""
echo "⚠️  For production, replace these self-signed certificates with ones from a trusted CA (Let's Encrypt, DigiCert, etc.)"
