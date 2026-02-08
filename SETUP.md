# EVHUB OCPI Hub - Phase 1 Setup Complete

## ✅ Phase 1: Core Infrastructure - COMPLETED

### What's been implemented:

#### 1. **Configuration Files**
- ✅ `config/ocpi.constants.js` - OCPI 2.2.1 constants and enums
- ✅ `config/ocpi.versions.js` - Version negotiation configuration

#### 2. **Utilities**
- ✅ `utils/ocpi.utils.js` - OCPI helper functions (RFC 3339, CiString, validation)
- ✅ `utils/token.generator.js` - Token generation, encryption, Base64 encoding
- ✅ `utils/ocpi.response.js` - Standardized OCPI response formatter

#### 3. **Middlewares**
- ✅ `middlewares/ocpi/ocpi.auth.js` - OCPI token authentication
- ✅ `middlewares/ocpi/ocpi.headers.js` - Routing headers validation
- ✅ `middlewares/ocpi/rate.limiter.js` - Rate limiting (100 req/min)
- ✅ `middlewares/error.handler.js` - Centralized error handling

#### 4. **Models**
- ✅ `models/ocpi/cpo.model.js` - CPO (Charge Point Operator) model

#### 5. **Controllers & Routes**
- ✅ `controllers/ocpi/versions.controller.js` - Version negotiation
- ✅ `routes/ocpi/versions.route.js` - OCPI entry points

#### 6. **Configuration**
- ✅ `.env.example` - Environment variables template
- ✅ Updated `main.js` with OCPI routes and error handling
- ✅ Updated `models/index.js` to load OCPI models

---

## 🚀 Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Setup environment
```bash
cp .env.example .env
nano .env
```

Configure these variables:
```env
# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=evhub_ocpi
DB_USER=evhub
DB_PASS=your_password

# OCPI
OCPI_COUNTRY_CODE=VN
OCPI_PARTY_ID=HUB
HUB_BASE_URL=https://api.hub.example.com

# Security
JWT_SECRET=your-secret-key
TOKEN_ENCRYPTION_KEY=32-byte-key-here-change-this
```

### 3. Create database
```bash
# PostgreSQL
createdb evhub_ocpi

# Or via psql
psql -U postgres
CREATE DATABASE evhub_ocpi;
\q
```

### 4. Start server
```bash
npm start
# Or with PM2
pm2 start main.js -i max --name evhub-ocpi
```

---

## 🧪 Test OCPI Endpoints

### Test versions endpoint
```bash
curl http://localhost:8080/ocpi/versions
```

Expected response:
```json
{
  "data": [
    {
      "version": "2.2.1",
      "url": "http://localhost:8080/ocpi/2.2.1"
    }
  ],
  "status_code": 1000,
  "status_message": "Success",
  "timestamp": "2026-01-26T10:30:00Z"
}
```

### Test version details
```bash
curl http://localhost:8080/ocpi/2.2.1
```

Expected response:
```json
{
  "data": {
    "version": "2.2.1",
    "endpoints": [
      {
        "identifier": "credentials",
        "role": "SENDER",
        "url": "http://localhost:8080/ocpi/2.2.1/credentials"
      },
      {
        "identifier": "locations",
        "role": "RECEIVER",
        "url": "http://localhost:8080/ocpi/sender/2.2.1/locations"
      }
      // ... more endpoints
    ]
  },
  "status_code": 1000,
  "status_message": "Success",
  "timestamp": "2026-01-26T10:30:00Z"
}
```

---

## 📁 Current Project Structure

```
evhub-ocpi/
├── config/
│   ├── constants.js
│   ├── errorStr.js
│   ├── ocpi.constants.js       ✅ NEW
│   └── ocpi.versions.js        ✅ NEW
│
├── controllers/
│   ├── user.controller.js
│   └── ocpi/                   ✅ NEW
│       └── versions.controller.js
│
├── middlewares/
│   ├── authorization.js
│   ├── log.js
│   ├── error.handler.js        ✅ NEW
│   └── ocpi/                   ✅ NEW
│       ├── ocpi.auth.js
│       ├── ocpi.headers.js
│       └── rate.limiter.js
│
├── models/
│   ├── index.js                ✅ UPDATED
│   ├── user.model.js
│   └── ocpi/                   ✅ NEW
│       └── cpo.model.js
│
├── routes/
│   ├── user.route.js
│   └── ocpi/                   ✅ NEW
│       └── versions.route.js
│
├── utils/
│   ├── utils.js
│   ├── ocpi.utils.js           ✅ NEW
│   ├── token.generator.js      ✅ NEW
│   └── ocpi.response.js        ✅ NEW
│
├── .env.example                ✅ NEW
├── main.js                     ✅ UPDATED
├── package.json
├── Plan.md
└── SETUP.md                    ✅ THIS FILE
```

---

## 🔜 Next Steps (Phase 1 Week 2)

### Credentials Module
- [ ] Create `models/ocpi/credentials.model.js`
- [ ] Create `controllers/ocpi/credentials.controller.js`
- [ ] Create `services/ocpi/credentials.service.js`
- [ ] Implement POST /ocpi/2.2.1/credentials
- [ ] Implement GET /ocpi/2.2.1/credentials
- [ ] Implement PUT /ocpi/2.2.1/credentials
- [ ] Add credentials routes

### Testing
- [ ] Setup Jest/Mocha
- [ ] Write unit tests for utilities
- [ ] Write integration tests for versions endpoint
- [ ] Create Postman collection

---

## 📝 Notes

- Database will auto-sync with `{alter: true}` in development
- Token encryption requires 32-byte key in `TOKEN_ENCRYPTION_KEY`
- Rate limiting: 100 requests per minute per CPO/IP
- All timestamps in RFC 3339 format (UTC)
- OCPI status codes follow specification (1000 = success, 2xxx = client errors, 3xxx = server errors)

---

## 🐛 Troubleshooting

### Database connection error
```bash
# Check PostgreSQL is running
sudo systemctl status postgresql

# Check credentials in .env
psql -U evhub -d evhub_ocpi
```

### Port already in use
```bash
# Find process using port 8080
lsof -i :8080
# Kill it
kill -9 <PID>
```

### Module not found errors
```bash
# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install
```

---

**Status**: Phase 1 Week 1 ✅ COMPLETE  
**Next**: Phase 1 Week 2 - Credentials Module  
**Date**: January 26, 2026
