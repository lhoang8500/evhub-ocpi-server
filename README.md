# EVHUB OCPI Hub Server

A complete OCPI 2.2.1-compliant Hub implementation that facilitates communication between Charge Point Operators (CPOs) and e-Mobility Service Providers (eMSPs). This hub acts as a central intermediary, managing charging infrastructure data, sessions, tariffs, and commands across multiple CPO networks.

## 📋 TODO List

### Upcoming Features

- [ ] **Web-based CMS (Content Management System)**
  - Admin dashboard for Hub management
  - CPO portal for self-service management
  - User-friendly interface for monitoring and analytics
  - Real-time statistics and reporting

- [ ] **Payment Integration**
  - MOMO wallet integration
  - VNPAY payment gateway
  - QR code payment support
  - Transaction history and reconciliation
  - Automatic billing for charging sessions

- [ ] **EV Driver Module**
  - Driver account registration and authentication
  - Vehicle management (add/remove/edit EVs)
  - Digital wallet and account balance management
  - Charging history and receipts
  - Favorite charging stations
  - Push notifications for session updates
  - Mobile app integration ready

## 📖 Terminology & Key Concepts

| Term | Description |
|------|-------------|
| **OCPI** | **Open Charge Point Interface** - A protocol for communication **between** different network operators (CPO ↔ eMSP, CPO ↔ Hub). Enables roaming and data exchange at the **business level**. |
| **OCPP** | **Open Charge Point Protocol** - A protocol for communication **within** a CPO's network (Charging Station ↔ CPO Server). Handles **device-level** control (start/stop charging, meter values, etc.). |
| **CPO** | **Charge Point Operator** - Entity that owns and operates EV charging stations. Uses OCPP to manage chargers, OCPI to share data with other networks. |
| **eMSP** | **e-Mobility Service Provider** - Company that provides charging services to EV drivers (mobile app, RFID cards). Uses OCPI to access charging stations from multiple CPOs. |
| **Hub** | **OCPI Hub** - Central intermediary that connects multiple CPOs and eMSPs using OCPI protocol, enabling seamless roaming across networks. |
| **EVSE** | **Electric Vehicle Supply Equipment** - A physical charging unit with one or more connectors (e.g., a charging pole with 2 plugs). |
| **Connector** | Individual charging plug/socket on an EVSE (Type 2, CCS, CHAdeMO, etc.). |
| **Location** | Physical site containing one or more EVSEs (e.g., parking lot, gas station). |
| **Session** | A single charging event from plug-in to plug-out, tracked in real-time. |
| **CDR** | **Charge Detail Record** - Final billing record generated after a session completes, containing energy consumed, duration, and costs. |
| **Tariff** | Pricing structure for charging (per kWh, per minute, flat fee, parking fee, etc.). |
| **TOKEN_A** | Initial registration token provided by Hub Admin to CPO for first-time OCPI handshake. |
| **TOKEN_C** | Operational token exchanged during OCPI credentials handshake, used for all subsequent API calls. |

### 🔄 OCPP vs OCPI - What's the Difference?

| Aspect | OCPP (Open Charge Point Protocol) | OCPI (Open Charge Point Interface) |
|--------|-----------------------------------|-------------------------------------|
| **Purpose** | Device control & monitoring | Business data exchange & roaming |
| **Communication** | Charging Station ↔ CPO Backend | CPO ↔ eMSP / CPO ↔ Hub |
| **Level** | **Hardware/Device Level** | **Business/Network Level** |
| **Use Cases** | Start/stop charging, get meter values, firmware updates, diagnostics | Share locations, tariffs, sessions, CDRs; enable roaming |
| **Data Flow** | Real-time device commands | Business transactions & records |
| **Example** | "Start charging on connector 1" | "Here are my 100 charging stations available for roaming" |
| **This Project** | ❌ Not implemented (CPO handles OCPP internally) | ✅ **Full OCPI 2.2.1 implementation** |

## Overview

The EVHUB OCPI Hub enables:
- **CPO Integration**: Charge Point Operators can register and push their charging infrastructure data (locations, EVSEs, connectors) to the Hub
- **Real-time Session Management**: Track active charging sessions with live updates from CPOs
- **Command Routing**: Send START_SESSION, STOP_SESSION commands from eMSPs to CPOs
- **Tariff Management**: Centralized pricing and tariff information
- **CDR Processing**: Charge Detail Records for billing and reconciliation
- **QR Code Resolution**: Convert legacy QR codes to OCPI identifiers for seamless integration
- **Multi-tenant Architecture**: Role-based access control (Hub Admin, CPO Admin, CPO User)

## Key Features

### OCPI 2.2.1 Compliance
- ✅ **Credentials Module** - CPO registration and token exchange (TOKEN_A ↔ TOKEN_C)
- ✅ **Versions Module** - OCPI version negotiation
- ✅ **Locations Module** - Charging station infrastructure management (Locations, EVSEs, Connectors)
- ✅ **Tariffs Module** - Complex pricing with energy, time, flat, and parking fees
- ✅ **Sessions Module** - Real-time charging session tracking
- ✅ **CDRs Module** - Charge Detail Records for billing
- ✅ **Commands Module** - Async command execution (START_SESSION, STOP_SESSION, RESERVE_NOW, UNLOCK_CONNECTOR)
- ✅ **QR Resolution** - Map legacy QR codes to OCPI identifiers

### Technical Features
- Multi-CPU clustering for high performance
- PostgreSQL with Sequelize ORM
- Comprehensive logging with console output
- OCPI-compliant response formatting
- Token-based authentication
- Role-based access control (RBAC)
- Request validation with Joi
- CORS support
- Error handling with proper HTTP status codes

## Project Structure

```
evhub-ocpi/
├── config/                      # Configuration files
│   ├── constants.js            # Application constants
│   ├── errorStr.js             # Error message definitions
│   └── ocpi.versions.js        # OCPI version configuration
│
├── controllers/                 # Request handlers
│   ├── cpo.controller.js       # CPO management (register, list, stats)
│   ├── qr.controller.js        # QR code resolution
│   ├── user.controller.js      # User authentication & management
│   └── ocpi/                   # OCPI module controllers
│       ├── credential.controller.js    # CPO credentials exchange
│       ├── version.controller.js       # OCPI versions
│       ├── locations.controller.js     # Charging infrastructure
│       ├── tariffs.controller.js       # Pricing management
│       ├── sessions.controller.js      # Charging sessions
│       ├── cdrs.controller.js          # Charge Detail Records
│       └── commands.controller.js      # Remote commands
│
├── services/                    # Business logic layer
│   ├── auth.service.js         # Authentication service
│   ├── cpo.service.js          # CPO management service
│   ├── qr.service.js           # QR resolution service
│   ├── database.js             # Database utilities
│   ├── cron.js                 # Scheduled tasks
│   └── ocpi/                   # OCPI module services
│       ├── credential.service.js
│       ├── locations.service.js
│       ├── tariffs.service.js
│       ├── sessions.service.js
│       ├── cdrs.service.js
│       └── commands.service.js
│
├── models/                      # Database models (Sequelize)
│   ├── index.js                # Model loader & associations
│   ├── user.model.js           # User with roles (HUB_ADMIN, CPO_ADMIN, CPO_USER)
│   └── ocpi/                   # OCPI data models
│       ├── cpo.model.js        # CPO registration
│       ├── credential.model.js # OCPI credentials
│       ├── location.model.js   # Charging locations
│       ├── evse.model.js       # Electric Vehicle Supply Equipment
│       ├── connector.model.js  # Charging connectors
│       ├── tariff.model.js     # Pricing tariffs
│       ├── session.model.js    # Charging sessions
│       ├── cdr.model.js        # Charge Detail Records
│       └── command.model.js    # Remote commands
│
├── routes/                      # API route definitions
│   ├── user.route.js           # User endpoints
│   ├── cpo.route.js            # CPO management endpoints
│   ├── qr.route.js             # QR resolution endpoints
│   └── ocpi/                   # OCPI endpoints
│       ├── version.route.js
│       ├── credential.route.js
│       ├── locations.route.js
│       ├── tariffs.route.js
│       ├── sessions.route.js
│       ├── cdrs.route.js
│       └── commands.route.js
│
├── middlewares/                 # Express middlewares
│   ├── auth.js                 # Authentication & authorization
│   ├── validator.js            # Request validation (Joi)
│   ├── log.js                  # Request/response logging
│   └── ocpi/                   # OCPI-specific middlewares
│       ├── ocpi.auth.js        # OCPI token authentication
│       └── ocpi.headers.js     # OCPI routing headers
│
├── validators/                  # Joi validation schemas
│   ├── cpo.schema.js
│   ├── qr.schema.js
│   └── ocpi/                   # OCPI validation schemas
│
├── logs/                        # Application logs
├── templates/                   # Email templates
├── test/                        # Test files
├── utils/                       # Utility functions
│   └── utils.js
├── .env                         # Environment variables
├── main.js                      # Application entry point
├── package.json                 # Dependencies
└── README.md                    # This file
```

## Architecture

### Hub Role

The EVHUB OCPI Hub operates in two primary roles:

1. **Receiver Role** (CPO → Hub):
   - CPOs push data TO the Hub
   - Modules: Credentials, Locations, Tariffs, Sessions, CDRs

2. **Sender Role** (Hub → CPO):
   - Hub sends commands TO CPOs
   - Modules: Commands, Tokens (authorization)

### System Architecture

```mermaid
graph TB
    subgraph "Hub Admin Interface"
        Admin[Hub Administrator]
    end
    
    subgraph "EVHUB OCPI Hub"
        Hub[OCPI Hub Server]
        Auth[Authentication & RBAC]
        DB[(PostgreSQL Database)]
        
        Hub --> Auth
        Hub --> DB
    end
    
    subgraph "CPO Network"
        CPO1[CPO 1<br/>Charging Stations]
        CPO2[CPO 2<br/>Charging Stations]
        CPO3[CPO N<br/>Charging Stations]
    end
    
    subgraph "eMSP Platform"
        eMSP[e-Mobility Service Provider]
    end
    
    Admin -->|Register CPO<br/>Manage Users| Hub
    
    CPO1 -->|Push: Locations, Sessions, CDRs<br/>OCPI 2.2.1| Hub
    CPO2 -->|Push: Locations, Sessions, CDRs<br/>OCPI 2.2.1| Hub
    CPO3 -->|Push: Locations, Sessions, CDRs<br/>OCPI 2.2.1| Hub
    
    Hub -->|Pull: Commands<br/>START/STOP Session| CPO1
    Hub -->|Pull: Commands<br/>START/STOP Session| CPO2
    Hub -->|Pull: Commands<br/>START/STOP Session| CPO3
    
    eMSP <-->|Query Locations<br/>Send Commands<br/>Get CDRs| Hub
    
    style Hub fill:#4A90E2,stroke:#2E5C8A,stroke-width:3px,color:#fff
    style DB fill:#50C878,stroke:#2D7A4A,stroke-width:2px,color:#fff
    style Admin fill:#FFB84D,stroke:#CC8A3D,stroke-width:2px
    style CPO1 fill:#E8E8E8,stroke:#666,stroke-width:2px
    style CPO2 fill:#E8E8E8,stroke:#666,stroke-width:2px
    style CPO3 fill:#E8E8E8,stroke:#666,stroke-width:2px
    style eMSP fill:#9B59B6,stroke:#6C3483,stroke-width:2px,color:#fff
```

### Detailed Data Flow

```mermaid
sequenceDiagram
    participant HubAdmin as Hub Admin
    participant CPO1 as CPO 1
    participant Hub as EVHUB OCPI Hub
    participant CPO2 as CPO 2
    participant eMSP as eMSP

    Note over HubAdmin,Hub: 1. CPO Registration (Internal Admin API)
    HubAdmin->>Hub: POST /api/v1/cpo/register
    Hub-->>HubAdmin: TOKEN_A

    Note over CPO1,Hub: 2. OCPI Handshake (Versions & Credentials)
    CPO1->>Hub: GET /ocpi/versions
    Hub-->>CPO1: [2.2.1]
    CPO1->>Hub: GET /ocpi/2.2.1
    Hub-->>CPO1: {credentials, locations, sessions, cdrs, commands}
    CPO1->>Hub: POST /ocpi/2.2.1/credentials (TOKEN_A)
    Note right of CPO1: {url, token, roles}
    Hub-->>CPO1: TOKEN_C
    Note left of Hub: Registration complete

    Note over CPO1,Hub: 3. Data Push (Receiver Role)
    CPO1->>Hub: PUT /ocpi/sender/2.2.1/locations (TOKEN_C)
    Hub-->>CPO1: Success
    CPO1->>Hub: PUT /ocpi/sender/2.2.1/sessions (TOKEN_C)
    Hub-->>CPO1: Success
    CPO1->>Hub: POST /ocpi/sender/2.2.1/cdrs (TOKEN_C)
    Hub-->>CPO1: Success

    Note over Hub,eMSP: 4. Command Flow (Sender Role)
    eMSP->>Hub: POST /commands/START_SESSION
    Hub->>CPO1: POST /commands/START_SESSION/cmd_123
    CPO1-->>Hub: Command accepted
    Hub-->>eMSP: Command received
    
    CPO1->>Hub: POST /ocpi/sender/2.2.1/commands/START_SESSION/cmd_123
    Note right of CPO1: Command result callback
    Hub->>eMSP: Command completed
    
    Note over CPO2,Hub: 5. Multiple CPO Support
    CPO2->>Hub: POST /ocpi/2.2.1/credentials (TOKEN_A)
    Hub-->>CPO2: TOKEN_C
    CPO2->>Hub: PUT /ocpi/sender/2.2.1/locations (TOKEN_C)
    Hub-->>CPO2: Success
```

## Dependencies

### Production Dependencies
- **express**: ^5.1.0 - Web framework
- **sequelize**: ^6.37.7 - PostgreSQL ORM
- **pg**: ^8.14.1 - PostgreSQL client
- **joi**: Latest - Request validation
- **cors**: ^2.8.5 - Cross-origin resource sharing
- **dotenv**: ^16.4.7 - Environment configuration
- **morgan**: ^1.10.0 - HTTP request logging
- **crypto**: ^1.0.1 - Password hashing and token generation
- **dayjs**: Latest - Date/time manipulation
- **nodemailer**: ^6.10.0 - Email service

### Development Dependencies
- **nodemon**: ^3.1.0 - Auto-restart during development

## Setup Instructions

### 1. Clone and Install

```bash
git clone <repository-url>
cd evhub-ocpi
npm install
```

### 2. Database Setup

Create PostgreSQL database:
```sql
CREATE DATABASE evhub_ocpi;
```

The application will automatically create tables on first run with Sequelize's `sync()` feature.

### 3. Environment Configuration

Create `.env` file in the root directory:

```env
# Server Configuration
API_PORT=8080
DEBUG=false

# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=evhub_ocpi
DB_USER=postgres
DB_PASS=your_password
DB_DIALECT=postgres
DB_MODULE=database
DB_POOL_ACQUIRE=30000
DB_POOL_IDLE=10000

# Hub Configuration
HUB_BASE_URL=https://admin.hub.com
HUB_COUNTRY_CODE=VN
HUB_PARTY_ID=HUB

# Mail Configuration (for user notifications)
MAIL_HOST=smtp.gmail.com
MAIL_PORT=465
MAIL_USER=your_email@gmail.com
MAIL_PASS=your_app_password
BASE_URL=http://localhost:8080

# Logging
LOG_DIR=logs
```

### 4. Start the Server

```bash
# Development mode (with nodemon)
npm run dev

# Production mode
node main.js
```

The server will start on `http://localhost:8080` (or your configured port).

### 5. Create First Admin User

Use SQL to create the first HUB_ADMIN:

```sql
INSERT INTO "User" (fullname, email, password, role, status, "lastActive")
VALUES (
  'Hub Administrator',
  'admin@hub.com',
  '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', -- sha256('123456')
  'HUB_ADMIN',
  'NORMAL',
  CURRENT_TIMESTAMP
);
```

Then login with:
- Email: `admin@hub.com`
- Password: `123456` (change immediately!)

## API Endpoints

### Authentication & User Management

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/v1/user/login` | User login | ❌ |
| POST | `/api/v1/user/logout` | User logout | ✅ |
| GET | `/api/v1/user/profile` | Get current user profile | ✅ |
| PUT | `/api/v1/user/profile` | Update user profile | ✅ |
| POST | `/api/v1/user/change-password` | Change password | ✅ |
| GET | `/api/v1/user/list` | List users (Admin) | ✅ Admin |
| POST | `/api/v1/user/create` | Create user (Admin) | ✅ Admin |
| PUT | `/api/v1/user/:user_id` | Update user (Admin) | ✅ Admin |
| DELETE | `/api/v1/user/:user_id` | Delete user (Admin) | ✅ Admin |

### CPO Management (Internal Hub Admin API)

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/v1/cpo/register` | Register new CPO | ✅ HUB_ADMIN |
| GET | `/api/v1/cpo/list` | List all CPOs | ✅ Admin |
| GET | `/api/v1/cpo/:cpo_id` | Get CPO details | ✅ Admin |
| PUT | `/api/v1/cpo/:cpo_id` | Update CPO info | ✅ Admin |
| DELETE | `/api/v1/cpo/:cpo_id` | Disable CPO | ✅ HUB_ADMIN |
| POST | `/api/v1/cpo/:cpo_id/activate` | Activate CPO | ✅ HUB_ADMIN |
| POST | `/api/v1/cpo/:cpo_id/suspend` | Suspend CPO | ✅ HUB_ADMIN |
| GET | `/api/v1/cpo/:cpo_id/stats` | Get CPO statistics | ✅ Admin |
| POST | `/api/v1/cpo/:cpo_id/regenerate-token` | Regenerate TOKEN_C | ✅ HUB_ADMIN |

### QR Resolution (Internal Hub API)

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/v1/qr/resolve` | Resolve QR code to OCPI identifiers | ❌ |

### OCPI Endpoints (Public - CPO Integration)

#### Versions & Credentials

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/ocpi/versions` | List supported OCPI versions | ❌ |
| GET | `/ocpi/2.2.1` | Version 2.2.1 endpoint details | ❌ |
| GET | `/ocpi/2.2.1/credentials` | Get Hub credentials | TOKEN_C |
| POST | `/ocpi/2.2.1/credentials` | Register CPO (TOKEN_A → TOKEN_C) | TOKEN_A |
| PUT | `/ocpi/2.2.1/credentials` | Update credentials | TOKEN_C |
| DELETE | `/ocpi/2.2.1/credentials` | Delete registration | TOKEN_C |

#### Locations Module (CPO → Hub)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/ocpi/sender/2.2.1/locations` | List locations |
| GET | `/ocpi/sender/2.2.1/locations/:country_code/:party_id/:location_id` | Get location |
| PUT | `/ocpi/sender/2.2.1/locations/:country_code/:party_id/:location_id` | Create/update location |
| PATCH | `/ocpi/sender/2.2.1/locations/:country_code/:party_id/:location_id` | Patch location |
| PUT | `/ocpi/sender/2.2.1/locations/:cc/:pi/:loc_id/:evse_uid` | Create/update EVSE |
| PATCH | `/ocpi/sender/2.2.1/locations/:cc/:pi/:loc_id/:evse_uid` | Patch EVSE |
| PUT | `/ocpi/sender/2.2.1/locations/:cc/:pi/:loc_id/:evse_uid/:conn_id` | Create/update Connector |
| PATCH | `/ocpi/sender/2.2.1/locations/:cc/:pi/:loc_id/:evse_uid/:conn_id` | Patch Connector |

#### Sessions Module (CPO → Hub)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/ocpi/sender/2.2.1/sessions` | List sessions |
| GET | `/ocpi/sender/2.2.1/sessions/:country_code/:party_id/:session_id` | Get session |
| PUT | `/ocpi/sender/2.2.1/sessions/:country_code/:party_id/:session_id` | Create/update session |
| PATCH | `/ocpi/sender/2.2.1/sessions/:country_code/:party_id/:session_id` | Update session |

#### Commands Module (Hub → CPO Callback)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/ocpi/sender/2.2.1/commands/:command_type/:command_id` | CPO sends command result |

## Role-Based Access Control (RBAC)

The system implements three user roles:

### HUB_ADMIN
- Full access to all Hub functions
- Can manage all CPOs
- Can manage all users
- Can perform all administrative tasks

### CPO_ADMIN
- Manage users within their own CPO only
- View their own CPO statistics
- Update their own CPO information
- Cannot access other CPOs' data

### CPO_USER
- Basic user role
- Can use API for integration
- Limited administrative access

## Authentication

All internal Hub API endpoints (user, CPO management) require authentication.

### Login Flow

1. **Login**: `POST /api/v1/user/login`
   ```json
   {
     "email": "user@example.com",
     "password": "your_password"
   }
   ```

2. **Response**:
   ```json
   {
     "status_code": 1000,
     "data": {
       "userId": 1,
       "fullname": "John Doe",
       "email": "user@example.com",
       "role": "HUB_ADMIN",
       "token": "abc123...",
       "expirationDate": "2026-03-07T10:00:00Z"
     }
   }
   ```

3. **Use Token**: Include in `Authorization` header:
   ```
   Authorization: Bearer abc123...
   ```

## OCPI Integration Flow

### CPO Registration Process

1. **Hub Admin registers CPO**:
   ```bash
   POST /api/v1/cpo/register
   {
     "party_id": "ABC",
     "country_code": "VN",
     "business_name": "Example CPO Ltd",
     "base_url": "https://api.cpo.com/ocpi"
   }
   ```

2. **Hub returns TOKEN_A**:
   ```json
   {
     "cpo_id": 1,
     "token_a": "A_xxxxxx...",
     "registration_url": "https://hub.com/ocpi/2.2.1/credentials"
   }
   ```

3. **CPO registers with Hub** (using TOKEN_A):
   ```bash
   POST https://hub.com/ocpi/2.2.1/credentials
   Authorization: Token A_xxxxxx...
   {
     "url": "https://api.cpo.com/ocpi/versions",
     "token": "CPO_generated_token_for_hub",
     "roles": [{"role": "CPO", "business_details": {...}}]
   }
   ```

4. **Hub responds with TOKEN_C**:
   ```json
   {
     "url": "https://hub.com/ocpi/versions",
     "token": "C_yyyyyy...",
     "roles": [{"role": "HUB"}]
   }
   ```

5. **CPO pushes data** (using TOKEN_C):
   ```bash
   PUT https://hub.com/ocpi/sender/2.2.1/locations/VN/ABC/LOC001
   Authorization: Token C_yyyyyy...
   ```

## Database Schema

### Key Tables

- **User**: System users with roles (HUB_ADMIN, CPO_ADMIN, CPO_USER)
- **CPO**: Charge Point Operators registered in the Hub
- **Credentials**: OCPI credentials for CPO-Hub communication
- **Location**: Charging station locations
- **EVSE**: Electric Vehicle Supply Equipment
- **Connector**: Individual charging connectors
- **Tariff**: Pricing information
- **Session**: Active and historical charging sessions
- **CDR**: Charge Detail Records for billing
- **Command**: Remote commands (START_SESSION, STOP_SESSION, etc.)

## Example Usage

### 1. Login as Admin

```bash
curl -X POST http://localhost:8080/api/v1/user/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@hub.com","password":"123456"}'
```

### 2. Register a CPO

```bash
curl -X POST http://localhost:8080/api/v1/cpo/register \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "party_id": "ABC",
    "country_code": "VN",
    "business_name": "ABC Charging Co.",
    "website": "https://abc.com",
    "base_url": "https://api.abc.com/ocpi"
  }'
```

### 3. View CPO Statistics

```bash
curl http://localhost:8080/api/v1/cpo/1/stats \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### 4. Resolve QR Code

```bash
curl -X POST http://localhost:8080/api/v1/qr/resolve \
  -H "Content-Type: application/json" \
  -d '{"qr_code":"EVBOX-LOC123-EVSE456-CONN1"}'
```

## Logging

The system provides comprehensive logging with emoji indicators:

- 🔐 `[AUTH ]` - Authentication events
- 👤 `[USER ]` - User management
- 🏢 `[CPO  ]` - CPO operations
- 🔍 `[QR   ]` - QR resolution
- 📡 `[OCPI ]` - OCPI protocol operations
- ✅ - Success
- ❌ - Error
- ⚠️ - Warning

Example log output:
```
2026-02-07 10:30:00 - [USER ] 📥 Login request: admin@hub.com
2026-02-07 10:30:00 - [AUTH ] ✅ Login successful: admin@hub.com (HUB_ADMIN)
2026-02-07 10:30:15 - [CPO  ] 📋 Listing CPOs with filters: {}
2026-02-07 10:30:15 - [CPO  ] ✅ Found 5 CPOs (showing 5)
```

## Testing

Run tests:
```bash
npm test
```

## Production Deployment

1. Set `DEBUG=false` in `.env`
2. Use process manager like PM2:
   ```bash
   pm2 start main.js -i max --name evhub-ocpi
   ```
3. Configure reverse proxy (nginx) for SSL
4. Set up database backups
5. Monitor logs and performance

## Security Considerations

- All passwords are hashed with SHA-256
- Token-based authentication with expiration
- Role-based access control (RBAC)
- OCPI token authentication for CPO integration
- SQL injection protection (Sequelize ORM)
- Request validation with Joi schemas
- CORS configuration for production

## Support & Documentation

- OCPI Specification: https://evroaming.org/wp-content/uploads/2024/11/OCPI-2.2.1-d2.pdf
- GitHub Issues: [Repository issues page]
- Documentation: See `docs/` folder for detailed module documentation

## License

MIT License - Copyright (c) 2026 lhoang8500

See [LICENSE](LICENSE) file for details.

---

**Built with ❤️ for the EV Charging Ecosystem**
