# Disaster Recovery Plan - HajjTrack Ecosystem
# Emergency procedures for critical incidents

## 🚨 Emergency Contacts

| Role | Name | Contact | Backup |
|------|------|---------|--------|
| On-Call Engineer | [Name] | +62-xxx-xxx-xxxx | [Backup] |
| Database Admin | [Name] | +62-xxx-xxx-xxxx | [Backup] |
| Infrastructure Lead | [Name] | +62-xxx-xxx-xxxx | [Backup] |
| Product Owner | [Name] | +62-xxx-xxx-xxxx | - |

**Emergency Hotline**: [Setup dedicated number]

## Incident Severity Levels

### P0 - Critical (Response: Immediate)
- Complete system outage
- Data breach or security incident
- Data loss or corruption
- Panic SOS system down during Hajj season

### P1 - High (Response: < 1 hour)
- Partial system outage (>50% users affected)
- MQTT broker down
- Database connection failures
- Authentication system down

### P2 - Medium (Response: < 4 hours)
- Performance degradation
- Single service down (others operational)
- Non-critical feature failures

### P3 - Low (Response: < 24 hours)
- Minor bugs
- UI issues
- Documentation updates

## 🔥 Critical Incident Response

### Step 1: Assess & Communicate (First 5 minutes)

1. **Verify the incident**
   ```bash
   # Check all service health
   curl http://api-gateway:8000/health
   curl http://iot-bridge:8001/health
   curl http://web-admin:3000/api/health
   ```

2. **Check monitoring dashboards**
   - Grafana: http://monitoring.hajjtrack.com:3001
   - Prometheus: http://monitoring.hajjtrack.com:9090
   - Sentry: https://sentry.io/hajjtrack

3. **Notify stakeholders**
   - Post in Slack #incidents channel
   - Update status page
   - Email critical stakeholders

### Step 2: Contain & Mitigate (First 15 minutes)

**For API Gateway/IoT Bridge Outage:**
```bash
# Check logs
docker logs hajjtrack-api-gateway --tail=100
docker logs hajjtrack-iot-bridge --tail=100

# Restart service
docker-compose restart api-gateway
docker-compose restart iot-bridge

# If restart fails, rollback
docker-compose down api-gateway
docker-compose up -d api-gateway --scale api-gateway=2
```

**For Database Issues:**
```bash
# Check Supabase status
curl https://status.supabase.com

# Check connection pool
psql -h <supabase-host> -U postgres -c "SELECT count(*) FROM pg_stat_activity;"

# Kill long-running queries
psql -h <supabase-host> -U postgres -c "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE state = 'active' AND query_start < NOW() - INTERVAL '5 minutes';"
```

**For MQTT Broker Down:**
```bash
# Check broker status
docker logs hajjtrack-mqtt-production --tail=100

# Restart broker
docker-compose restart mqtt-broker

# Verify connectivity
mosquitto_sub -h mqtt-broker -p 8883 -t '$SYS/#' -C 1 --cafile certs/ca.crt -u admin -P <password>
```

### Step 3: Restore Service (Target: < 30 minutes)

**Rollback to Last Known Good Version:**
```bash
# Check current version
docker ps | grep hajjtrack

# Pull previous version
docker pull ghcr.io/your-org/hajjtrack-api-gateway:previous-tag

# Deploy previous version
docker-compose down
docker-compose -f docker-compose.production.yml up -d

# Verify services
./scripts/smoke-test.sh
```

**Database Restore from Backup:**
```bash
# List available backups
aws s3 ls s3://hajjtrack-backups/database/ --recursive

# Download latest backup
aws s3 cp s3://hajjtrack-backups/database/backup-20250128.sql.gz .

# Restore database
gunzip backup-20250128.sql.gz
psql -h <supabase-host> -U postgres -d hajjtrack < backup-20250128.sql

# Verify data integrity
psql -h <supabase-host> -U postgres -d hajjtrack -c "SELECT COUNT(*) FROM jamaah_profiles;"
```

### Step 4: Post-Incident (Within 24 hours)

1. **Write Post-Mortem** (use template in `docs/post-mortems/`)
2. **Update runbooks** if new procedures discovered
3. **Schedule team debrief**
4. **Create action items** for prevention

## 🔄 Backup & Restore Procedures

### Automated Daily Backups

**Database Backup (Automated):**
```bash
#!/bin/bash
# Location: scripts/backup-database.sh

DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="backup-${DATE}.sql"

pg_dump -h <supabase-host> -U postgres -d hajjtrack > $BACKUP_FILE

# Compress
gzip $BACKUP_FILE

# Upload to S3
aws s3 cp ${BACKUP_FILE}.gz s3://hajjtrack-backups/database/

# Retain only last 30 days
aws s3 ls s3://hajjtrack-backups/database/ | \
  head -n -30 | \
  awk '{print $4}' | \
  xargs -I {} aws s3 rm s3://hajjtrack-backups/database/{}

# Verify backup
gunzip -t ${BACKUP_FILE}.gz && echo "✅ Backup verified" || echo "❌ Backup corrupted"
```

**Setup Cron Job:**
```bash
# Run daily at 2 AM
0 2 * * * /opt/hajjtrack/scripts/backup-database.sh >> /var/log/backup.log 2>&1
```

### Configuration Backup

```bash
# Backup all configs weekly
tar -czf config-backup-$(date +%Y%m%d).tar.gz \
  infra/mosquitto/config/ \
  services/*/env \
  apps/*/.env

# Upload to S3
aws s3 cp config-backup-$(date +%Y%m%d).tar.gz s3://hajjtrack-backups/configs/
```

### Docker Volumes Backup

```bash
# Backup MQTT data
docker run --rm -v hajjtrack_mosquitto-data:/data -v $(pwd):/backup \
  alpine tar czf /backup/mqtt-data-$(date +%Y%m%d).tar.gz /data

# Backup Prometheus data
docker run --rm -v hajjtrack_prometheus-data:/data -v $(pwd):/backup \
  alpine tar czf /backup/prometheus-data-$(date +%Y%m%d).tar.gz /data
```

## 🔐 Security Incident Response

### Data Breach Protocol

1. **Immediate Actions:**
   - Isolate affected systems
   - Revoke all API keys and tokens
   - Reset all passwords
   - Enable 2FA for all accounts

2. **Investigation:**
   ```bash
   # Check access logs
   docker logs hajjtrack-api-gateway | grep -i "401\|403\|500"
   
   # Check Supabase audit logs
   psql -h <host> -U postgres -c "SELECT * FROM audit_log WHERE created_at > NOW() - INTERVAL '24 hours';"
   
   # Check for suspicious queries
   psql -h <host> -U postgres -c "SELECT pid, usename, query, state FROM pg_stat_activity;"
   ```

3. **Notification:**
   - Notify affected users within 72 hours
   - Report to authorities if required by law
   - Update security documentation

### Compromised API Key

```bash
# Rotate API keys immediately
openssl rand -hex 32 > new-api-key.txt

# Update environment variables
kubectl set env deployment/api-gateway IOT_API_KEY=$(cat new-api-key.txt)

# Restart services
kubectl rollout restart deployment/api-gateway
kubectl rollout restart deployment/iot-bridge

# Invalidate old keys in database
psql -h <host> -U postgres -c "UPDATE api_keys SET revoked=true WHERE key='old-key';"
```

## 📊 Recovery Time Objectives (RTO)

| Component | RTO | RPO | Priority |
|-----------|-----|-----|----------|
| Panic SOS System | 5 min | 0 | P0 |
| API Gateway | 15 min | 5 min | P0 |
| IoT Bridge | 15 min | 5 min | P0 |
| Database | 30 min | 1 hour | P0 |
| Web Admin Dashboard | 30 min | 1 hour | P1 |
| Mobile App | 1 hour | 1 hour | P1 |
| Monitoring (Grafana) | 2 hours | 24 hours | P2 |

## 🧪 Disaster Recovery Testing

**Quarterly DR Drill Schedule:**

1. **Q1**: Database restore test
2. **Q2**: Full system restore from backups
3. **Q3**: Failover to secondary region
4. **Q4**: Security breach simulation

**Test Checklist:**
- [ ] Backup restoration works
- [ ] Services can restart within RTO
- [ ] Data integrity verified
- [ ] Communication protocols tested
- [ ] Runbooks updated
- [ ] Team trained on procedures

## 📱 Status Page Template

Update status page at: https://status.hajjtrack.com

```markdown
## [YYYY-MM-DD HH:MM WIB] - [Severity] - [Component]

**Status**: Investigating / Identified / Monitoring / Resolved

**Impact**: [Describe user impact]

**Updates**:
- HH:MM - [Update message]
- HH:MM - [Update message]

**Resolution**: [What fixed it]

**Preventive Measures**: [What we're doing to prevent this]
```

## 🔧 Maintenance Mode

**Enable Maintenance Mode:**
```bash
# Put up maintenance page
kubectl scale deployment web-admin --replicas=0
kubectl apply -f k8s/maintenance-page.yml

# Notify users
./scripts/send-maintenance-notification.sh

# Take database backup before maintenance
./scripts/backup-database.sh
```

**Disable Maintenance Mode:**
```bash
# Remove maintenance page
kubectl delete -f k8s/maintenance-page.yml
kubectl scale deployment web-admin --replicas=3

# Run smoke tests
./scripts/smoke-test.sh

# Notify users service is back
./scripts/send-service-restored-notification.sh
```

## 📞 Communication Templates

### Incident Notification (Slack)
```
🚨 **INCIDENT DETECTED** 🚨
Severity: P0
Component: [Component Name]
Impact: [User Impact]
Status: Investigating
Incident Commander: @[name]
War Room: #incident-[timestamp]
```

### User Notification (Email)
```
Subject: HajjTrack Service Disruption - [Component]

Dear HajjTrack Users,

We are currently experiencing issues with [component]. 

What happened: [Brief description]
Impact: [What users can't do]
Status: [Current status]
ETA: [Expected resolution time]

We apologize for the inconvenience. Updates: https://status.hajjtrack.com

- HajjTrack Team
```

---

**Last Updated**: 2025-01-28
**Next Review**: 2025-04-28
**Owner**: Infrastructure Team
