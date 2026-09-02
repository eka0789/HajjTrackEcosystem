# Deployment Runbook - HajjTrack Ecosystem
# Production deployment procedures and checklist

## Pre-Deployment Checklist

### 1. Environment Preparation

- [ ] **Generate MQTT Certificates**
  ```bash
  cd infra/mosquitto/scripts
  ./generate-mqtt-certs.sh
  ```

- [ ] **Create MQTT Users**
  ```bash
  cd infra/mosquitto/scripts
  ./create-mqtt-users.sh
  ```
  
  Create users with strong passwords:
  - `admin` - Full access
  - `iot_bridge` - Write to IoT topics
  - `api_gateway` - Read/Write access
  - `web_dashboard` - Read-only

- [ ] **Set Environment Variables**
  
  Copy and configure all `.env.example` files:
  ```bash
  cp services/api-gateway/.env.example services/api-gateway/.env
  cp services/iot-bridge/.env.example services/iot-bridge/.env
  cp apps/web-admin/.env.example apps/web-admin/.env
  ```
  
  **Required secrets:**
  - `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`
  - `IOT_API_KEY` (generate with `openssl rand -hex 32`)
  - `JWT_SECRET_KEY` (generate with `openssl rand -hex 32`)
  - `MQTT_PASSWORD` for each service
  - `SENTRY_DSN` (if using Sentry)

### 2. Database Setup

- [ ] **Run Database Migrations**
  ```bash
  # Execute schema files in order
  psql -h <supabase-host> -U postgres -d postgres -f packages/database/schema.sql
  psql -h <supabase-host> -U postgres -d postgres -f packages/database/schema_part2.sql
  psql -h <supabase-host> -U postgres -d postgres -f packages/database/schema_part3.sql
  ```

- [ ] **Seed Initial Data** (optional for demo)
  ```bash
  psql -h <supabase-host> -U postgres -d postgres -f packages/database/seed.sql
  ```

- [ ] **Verify RLS Policies**
  - Check Row Level Security is enabled
  - Test policies with different user roles

### 3. Secret Management

**🔐 Store secrets in a secure manager:**

**Option A: AWS Secrets Manager**
```bash
aws secretsmanager create-secret --name hajjtrack/production/api-gateway \
  --secret-string file://secrets.json
```

**Option B: HashiCorp Vault**
```bash
vault kv put secret/hajjtrack/production \
  supabase_key=xxx \
  mqtt_password=xxx \
  jwt_secret=xxx
```

**Option C: Kubernetes Secrets**
```bash
kubectl create secret generic hajjtrack-secrets \
  --from-literal=supabase-key=xxx \
  --from-literal=mqtt-password=xxx
```

### 4. Infrastructure Preparation

- [ ] **Setup CDN** (CloudFlare/AWS CloudFront)
  - Configure DNS records
  - Enable SSL/TLS
  - Setup caching rules

- [ ] **Setup Load Balancer**
  - Configure health checks
  - Enable SSL termination
  - Setup backend pools

- [ ] **Firewall Rules**
  - Allow only necessary ports
  - Restrict MQTT to internal network
  - Enable DDoS protection

## Deployment Steps

### Step 1: Build Docker Images

```bash
# Production build
docker-compose -f docker-compose.production.yml build
```

### Step 2: Start Services

```bash
# Start all services
docker-compose -f docker-compose.production.yml up -d

# Verify all containers are running
docker-compose -f docker-compose.production.yml ps
```

### Step 3: Verify Health Checks

```bash
# Check API Gateway
curl http://localhost:8000/health

# Check IoT Bridge
curl http://localhost:8001/health

# Check Web Admin
curl http://localhost:3000/api/health

# Check MQTT Broker
mosquitto_sub -h localhost -p 8883 -t '$SYS/#' -C 1 --cafile infra/mosquitto/certs/ca.crt -u admin -P <password>
```

### Step 4: Smoke Tests

- [ ] **Test Authentication**
  ```bash
  curl -X POST http://localhost:8000/api/v1/auth/login \
    -H "Content-Type: application/json" \
    -d '{"email": "test@example.com", "password": "test123"}'
  ```

- [ ] **Test IoT Bridge**
  ```bash
  curl -X POST http://localhost:8001/api/v1/iot/panic \
    -H "X-API-Key: your-iot-api-key" \
    -H "Content-Type: application/json" \
    -d '{
      "device_id": "test-device-001",
      "jamaah_id": "test-jamaah-001",
      "latitude": -6.2088,
      "longitude": 106.8456
    }'
  ```

- [ ] **Test Web Admin**
  - Open https://admin.hajjtrack.com
  - Login with test credentials
  - Verify dashboard loads
  - Check real-time map

### Step 5: Monitoring Setup

- [ ] **Access Grafana Dashboard**
  - Navigate to http://localhost:3001
  - Login with configured credentials
  - Import HajjTrack dashboards

- [ ] **Verify Prometheus Targets**
  - Navigate to http://localhost:9090/targets
  - Ensure all services are UP

- [ ] **Test Sentry Error Tracking**
  - Trigger test error
  - Verify error appears in Sentry dashboard

## Post-Deployment Verification

### Critical Paths to Test

1. **Panic SOS Flow**
   - Mobile app sends panic alert
   - IoT Bridge receives and publishes to MQTT
   - API Gateway subscribes and stores in database
   - Web Admin receives real-time notification
   - Alert appears on dashboard map

2. **Telemetry Flow**
   - Device sends battery/location data
   - Data flows through IoT Bridge → MQTT → Database
   - Dashboard updates device status

3. **Authentication Flow**
   - User login (mobile & web)
   - JWT token generation
   - Protected endpoint access

### Performance Checks

- [ ] Response time < 200ms for API endpoints
- [ ] MQTT message latency < 100ms
- [ ] Web Admin loads in < 3 seconds
- [ ] Database queries < 50ms

## Rollback Procedure

If deployment fails:

```bash
# Stop new containers
docker-compose -f docker-compose.production.yml down

# Rollback to previous version
docker-compose -f docker-compose.production.yml pull <previous-tag>
docker-compose -f docker-compose.production.yml up -d

# Verify rollback
curl http://localhost:8000/health
```

## Monitoring & Alerting

### Key Metrics to Monitor

- **API Gateway**: Request rate, error rate, latency
- **IoT Bridge**: Message throughput, MQTT connection status
- **MQTT Broker**: Connected clients, message queue depth
- **Database**: Query performance, connection pool
- **Web Admin**: Page load time, user sessions

### Alert Thresholds

- Error rate > 5%
- Response time > 1000ms (p95)
- MQTT disconnection
- Database connection failures
- Disk usage > 80%
- Memory usage > 85%

## Maintenance Windows

- **Planned Maintenance**: Sunday 02:00-04:00 WIB
- **Emergency Hotfix**: Anytime with approval

## Support Contacts

- **On-Call Engineer**: [phone/slack]
- **Database Admin**: [contact]
- **Infrastructure Team**: [contact]
- **Security Team**: [contact]

## Useful Commands

```bash
# View logs
docker-compose logs -f api-gateway
docker-compose logs -f iot-bridge

# Restart service
docker-compose restart api-gateway

# Scale service
docker-compose up -d --scale api-gateway=3

# Database backup
pg_dump -h <host> -U postgres -d hajjtrack > backup-$(date +%Y%m%d).sql

# Check resource usage
docker stats

# View MQTT messages
mosquitto_sub -h localhost -p 8883 -t 'hajjtrack/#' -u admin -P <password> --cafile certs/ca.crt
```
