#!/bin/bash

# ==========================================
# Create MQTT Users with Password Authentication
# Requires mosquitto_passwd utility
# ==========================================

set -e

PASSWD_FILE="../config/passwd"

echo "🔐 Creating MQTT Users..."

# Remove old password file if exists
rm -f "$PASSWD_FILE"

# Create users (prompt will ask for password)
echo "Creating admin user..."
mosquitto_passwd -c "$PASSWD_FILE" admin

echo "Creating iot_bridge user..."
mosquitto_passwd "$PASSWD_FILE" iot_bridge

echo "Creating api_gateway user..."
mosquitto_passwd "$PASSWD_FILE" api_gateway

echo "Creating web_dashboard user..."
mosquitto_passwd "$PASSWD_FILE" web_dashboard

echo "✅ MQTT users created in $PASSWD_FILE"
echo ""
echo "⚠️  Store these credentials in a secure secret manager (AWS Secrets Manager, HashiCorp Vault, etc.)"
