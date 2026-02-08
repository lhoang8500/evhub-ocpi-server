# OCPI Sessions Module - Technical Documentation

## Overview

The Sessions Module implements OCPI 2.2.1 charging session management functionality. It allows CPOs (Charge Point Operators) to track and manage charging sessions, including real-time status updates, energy consumption, and cost calculation.

## Table of Contents

1. [Architecture](#architecture)
2. [Data Model](#data-model)
3. [API Endpoints](#api-endpoints)
4. [Business Logic](#business-logic)
5. [Validation Rules](#validation-rules)
6. [Session Lifecycle](#session-lifecycle)
7. [Error Handling](#error-handling)
8. [Examples](#examples)

## Architecture

### Module Structure

```
sessions/
├── models/ocpi/session.model.js          # Database model
├── services/ocpi/sessions.service.js     # Business logic
├── controllers/ocpi/sessions.controller.js # HTTP handlers
├── routes/ocpi/sessions.route.js         # Route definitions
├── validators/ocpi/session.schema.js     # Joi validation schemas
└── migrations/20260127_create_sessions_table.sql
```

### Technology Stack

- **Framework**: Express.js
- **ORM**: Sequelize
- **Database**: PostgreSQL
- **Validation**: Joi
- **Authentication**: OCPI Token-based

## Data Model

### Session Entity

```javascript
{
  id: string(36),                    // Unique session identifier
  country_code: string(2),           // ISO-3166 alpha-2 country code
  party_id: string(3),               // CPO party identifier
  
  // Location information
  location_id: string(36),           // Reference to Location
  evse_uid: string(36),              // Reference to EVSE
  connector_id: string(36),          // Reference to Connector
  
  // Authorization
  auth_id: string(36),               // Authorization identifier
  auth_method: enum,                 // AUTH_REQUEST | COMMAND | WHITELIST
  authorization_reference: string(36), // Optional eMSP reference
  
  // Time tracking
  start_date_time: DateTime,         // Session start time
  end_date_time: DateTime,           // Session end time (optional)
  
  // Energy & Cost
  kwh: decimal(10,3),                // Total energy consumed
  currency: string(3),               // ISO 4217 currency code
  total_cost_excl_vat: decimal(10,4), // Cost excluding VAT
  total_cost_incl_vat: decimal(10,4), // Cost including VAT
  
  // Session data
  charging_periods: JSON,            // Array of charging periods
  cdr_token: JSON,                   // Token information
  status: enum,                      // ACTIVE | COMPLETED | INVALID | PENDING
  
  // Metadata
  meter_id: string(255),             // Energy meter identifier
  last_updated: DateTime,            // Last modification time
  created_at: DateTime,              // Creation time
  updated_at: DateTime               // Update time
}
```

### Status Values

- **PENDING**: Session created but charging not yet started
- **ACTIVE**: Charging in progress
- **COMPLETED**: Charging finished successfully
- **INVALID**: Session marked as invalid

### CDR Token Structure

```javascript
{
  country_code: string(2),    // Token issuer country
  party_id: string(3),        // Token issuer party ID
  uid: string(36),            // Unique token identifier
  type: enum,                 // AD_HOC_USER | APP_USER | OTHER | RFID
  contract_id: string(36)     // Contract identifier
}
```

### Charging Period Structure

```javascript
{
  start_date_time: DateTime,  // Period start time
  dimensions: [               // Consumed dimensions
    {
      type: enum,             // ENERGY | FLAT | MAX_CURRENT | MIN_CURRENT | PARKING_TIME | TIME
      volume: number          // Amount consumed
    }
  ],
  tariff_id: string(36)       // Optional tariff reference
}
```

## API Endpoints

### 1. GET /ocpi/sender/2.2.1/sessions

**Description**: Retrieve a list of sessions

**Query Parameters**:
- `date_from` (optional): Filter sessions updated after this date (ISO 8601)
- `date_to` (optional): Filter sessions updated before this date (ISO 8601)
- `offset` (optional): Pagination offset (default: 0)
- `limit` (optional): Pagination limit (default: 25, max: 100)

**Response**:
```json
{
  "status_code": 1000,
  "status_message": "Success",
  "timestamp": "2024-01-27T10:00:00Z",
  "data": [
    {
      "country_code": "VN",
      "party_id": "CPO",
      "id": "SESSION-001",
      "start_date_time": "2024-01-27T10:00:00Z",
      "kwh": 12.5,
      "status": "COMPLETED",
      ...
    }
  ]
}
```

**Headers**:
- `Link`: Pagination links (first, prev, next, last)
- `X-Total-Count`: Total number of sessions
- `X-Limit`: Current limit value

### 2. GET /ocpi/sender/2.2.1/sessions/:country_code/:party_id/:session_id

**Description**: Retrieve a specific session

**Path Parameters**:
- `country_code`: ISO-3166 alpha-2 country code
- `party_id`: CPO party identifier (3 characters)
- `session_id`: Unique session identifier

**Response**:
```json
{
  "status_code": 1000,
  "status_message": "Success",
  "timestamp": "2024-01-27T10:00:00Z",
  "data": {
    "country_code": "VN",
    "party_id": "CPO",
    "id": "SESSION-001",
    ...
  }
}
```

### 3. PUT /ocpi/sender/2.2.1/sessions/:country_code/:party_id/:session_id

**Description**: Create or replace a session

**Path Parameters**: Same as GET single session

**Request Body**:
```json
{
  "country_code": "VN",
  "party_id": "CPO",
  "id": "SESSION-001",
  "start_date_time": "2024-01-27T10:00:00Z",
  "kwh": 0,
  "cdr_token": {
    "country_code": "VN",
    "party_id": "MSP",
    "uid": "TOKEN-123",
    "type": "RFID",
    "contract_id": "CONTRACT-001"
  },
  "auth_method": "AUTH_REQUEST",
  "location_id": "LOC-001",
  "evse_uid": "EVSE-001",
  "connector_id": "1",
  "currency": "VND",
  "status": "PENDING",
  "last_updated": "2024-01-27T10:00:00Z"
}
```

**Response**:
```json
{
  "status_code": 1000,
  "status_message": "Success",
  "timestamp": "2024-01-27T10:00:00Z",
  "data": { ... }
}
```

### 4. PATCH /ocpi/sender/2.2.1/sessions/:country_code/:party_id/:session_id

**Description**: Partially update a session

**Path Parameters**: Same as GET single session

**Request Body** (all fields optional, but at least one required):
```json
{
  "kwh": 12.5,
  "status": "COMPLETED",
  "end_date_time": "2024-01-27T11:00:00Z",
  "charging_periods": [...],
  "total_cost": {
    "excl_vat": 50000,
    "incl_vat": 55000
  },
  "last_updated": "2024-01-27T11:00:00Z"
}
```

## Business Logic

### SessionsService

Located at: `services/ocpi/sessions.service.js`

#### Methods

##### getSessions(cpo, query)

**Purpose**: Retrieve paginated list of sessions for a CPO

**Parameters**:
- `cpo`: CPO object from middleware
- `query`: Query parameters (date_from, date_to, offset, limit)

**Returns**: 
```javascript
{
  sessions: [...],  // Array of formatted sessions
  total: number,    // Total count for pagination
  offset: number,   // Current offset
  limit: number     // Current limit
}
```

**Logic**:
1. Parse pagination parameters (offset, limit)
2. Build date filter conditions
3. Query database with filters and pagination
4. Format response according to OCPI specification
5. Return sessions with pagination metadata

##### getSession(cpo, country_code, party_id, session_id)

**Purpose**: Retrieve a single session

**Parameters**:
- `cpo`: CPO object
- `country_code`: Country code to validate
- `party_id`: Party ID to validate
- `session_id`: Session identifier

**Returns**: Formatted session object or null

**Logic**:
1. Query session by ID and CPO
2. Validate party identifiers match
3. Format and return session

##### putSession(cpo, country_code, party_id, session_id, sessionData)

**Purpose**: Create or replace a session

**Parameters**:
- `cpo`: CPO object
- `country_code`, `party_id`, `session_id`: Path parameters
- `sessionData`: Complete session data

**Returns**: Created/updated session

**Logic**:
1. Validate party identifiers
2. Check if session exists
3. If exists: Update all fields
4. If not exists: Create new session
5. Return formatted session

##### patchSession(cpo, country_code, party_id, session_id, updates)

**Purpose**: Partially update a session

**Parameters**:
- `cpo`: CPO object
- `country_code`, `party_id`, `session_id`: Path parameters
- `updates`: Object with fields to update

**Returns**: Updated session

**Logic**:
1. Validate party identifiers
2. Find existing session
3. Merge updates with existing data
4. Update last_updated timestamp
5. Save and return formatted session

##### formatSessionResponse(session)

**Purpose**: Format session for OCPI response

**Logic**:
1. Convert database fields to OCPI format
2. Parse JSON fields (cdr_token, charging_periods)
3. Format dates to ISO 8601
4. Build cost object if present
5. Return formatted object

## Validation Rules

### Session PUT Validation

**Required Fields**:
- country_code (2 characters, uppercase)
- party_id (3 characters, uppercase)
- id (max 36 characters)
- start_date_time (ISO 8601)
- kwh (decimal, min 0)
- cdr_token (object)
- auth_method (enum)
- location_id, evse_uid, connector_id
- currency (3 characters)
- status (enum)
- last_updated (ISO 8601)

**Location Reference Validation**:
- `location_id` must exist and belong to the authenticated CPO
- `evse_uid` must exist within the specified location
- `connector_id` must exist within the specified EVSE
- All references are validated before session creation

**Optional Fields**:
- end_date_time
- authorization_reference
- meter_id
- charging_periods
- total_cost

### Session PATCH Validation

**At least one field required**:
- kwh
- end_date_time
- charging_periods
- total_cost
- status
- last_updated

### CDR Token Validation

**Required Fields**:
- country_code (2 characters)
- party_id (3 characters)
- uid (max 36 characters)
- type (AD_HOC_USER | APP_USER | OTHER | RFID)
- contract_id (max 36 characters)

### Charging Period Validation

**Required Fields**:
- start_date_time (ISO 8601)
- dimensions (array, at least 1 item)
  - type (ENERGY | FLAT | MAX_CURRENT | MIN_CURRENT | PARKING_TIME | TIME)
  - volume (positive number)

**Optional Fields**:
- tariff_id

## Session Lifecycle

### 1. Session Creation (PENDING)

```javascript
PUT /sessions/VN/CPO/SESSION-001
{
  "status": "PENDING",
  "kwh": 0,
  "start_date_time": "2024-01-27T10:00:00Z",
  ...
}
```

### 2. Session Start (ACTIVE)

```javascript
PATCH /sessions/VN/CPO/SESSION-001
{
  "status": "ACTIVE",
  "kwh": 0
}
```

### 3. Session Progress Updates

```javascript
PATCH /sessions/VN/CPO/SESSION-001
{
  "kwh": 5.5,
  "charging_periods": [
    {
      "start_date_time": "2024-01-27T10:00:00Z",
      "dimensions": [
        {"type": "ENERGY", "volume": 5.5},
        {"type": "TIME", "volume": 0.5}
      ]
    }
  ]
}
```

### 4. Session Completion

```javascript
PATCH /sessions/VN/CPO/SESSION-001
{
  "status": "COMPLETED",
  "end_date_time": "2024-01-27T11:00:00Z",
  "kwh": 12.5,
  "total_cost": {
    "excl_vat": 50000,
    "incl_vat": 55000
  }
}
```

## Error Handling

### OCPI Status Codes

- **1000**: Success
- **2001**: Invalid or missing parameters
- **2002**: Not enough information
- **2003**: Unknown location/session
- **3000**: Generic server error

### Error Response Format

```json
{
  "status_code": 2001,
  "status_message": "Invalid party identifiers",
  "timestamp": "2024-01-27T10:00:00Z"
}
```

### Common Errors

#### 1. Invalid Party Identifiers (2001)

**Trigger**: country_code or party_id doesn't match session owner

**Response**:
```json
{
  "status_code": 2001,
  "status_message": "Invalid party identifiers. Session belongs to VN/CPO"
}
```

#### 2. Session Not Found (2003)

**Trigger**: Requesting non-existent session

**Response**:
```json
{
  "status_code": 2003,
  "status_message": "Session not found"
}
```

#### 3. Validation Error (2001)

**Trigger**: Invalid request data

**Response**:
```json
{
  "status_code": 2001,
  "status_message": "\"kwh\" must be greater than or equal to 0"
}
```

#### 4. Location Reference Error (2001)

**Trigger**: location_id, evse_uid, or connector_id not found or doesn't belong to CPO

**Response**:
```json
{
  "status_code": 2001,
  "status_message": "Location not found or does not belong to this CPO: LOC-999"
}
```

**Or**:
```json
{
  "status_code": 2001,
  "status_message": "EVSE not found in location LOC-001: EVSE-999"
}
```

**Or**:
```json
{
  "status_code": 2001,
  "status_message": "Connector not found in EVSE EVSE-001: 99"
}
```

## Examples

### Example 1: Complete Session Flow

```bash
# 1. Create session
curl -X PUT \
  -H "Authorization: Token YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "country_code": "VN",
    "party_id": "CPO",
    "id": "SESSION-001",
    "start_date_time": "2024-01-27T10:00:00Z",
    "kwh": 0,
    "cdr_token": {
      "country_code": "VN",
      "party_id": "MSP",
      "uid": "TOKEN-123",
      "type": "RFID",
      "contract_id": "CONTRACT-001"
    },
    "auth_method": "AUTH_REQUEST",
    "location_id": "LOC-001",
    "evse_uid": "EVSE-001",
    "connector_id": "1",
    "currency": "VND",
    "status": "PENDING",
    "last_updated": "2024-01-27T10:00:00Z"
  }' \
  https://admin.hub.com/ocpi/sender/2.2.1/sessions/VN/CPO/SESSION-001

# 2. Start charging
curl -X PATCH \
  -H "Authorization: Token YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "status": "ACTIVE",
    "last_updated": "2024-01-27T10:05:00Z"
  }' \
  https://admin.hub.com/ocpi/sender/2.2.1/sessions/VN/CPO/SESSION-001

# 3. Update progress
curl -X PATCH \
  -H "Authorization: Token YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "kwh": 5.5,
    "charging_periods": [
      {
        "start_date_time": "2024-01-27T10:05:00Z",
        "dimensions": [
          {"type": "ENERGY", "volume": 5.5}
        ]
      }
    ],
    "last_updated": "2024-01-27T10:30:00Z"
  }' \
  https://admin.hub.com/ocpi/sender/2.2.1/sessions/VN/CPO/SESSION-001

# 4. Complete session
curl -X PATCH \
  -H "Authorization: Token YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "status": "COMPLETED",
    "end_date_time": "2024-01-27T11:00:00Z",
    "kwh": 12.5,
    "total_cost": {
      "excl_vat": 50000,
      "incl_vat": 55000
    },
    "last_updated": "2024-01-27T11:00:00Z"
  }' \
  https://admin.hub.com/ocpi/sender/2.2.1/sessions/VN/CPO/SESSION-001
```

### Example 2: Query Sessions with Filters

```bash
# Get all sessions updated today
curl -X GET \
  -H "Authorization: Token YOUR_TOKEN" \
  "https://admin.hub.com/ocpi/sender/2.2.1/sessions?date_from=2024-01-27T00:00:00Z"

# Get sessions with pagination
curl -X GET \
  -H "Authorization: Token YOUR_TOKEN" \
  "https://admin.hub.com/ocpi/sender/2.2.1/sessions?offset=0&limit=10"

# Get sessions in date range
curl -X GET \
  -H "Authorization: Token YOUR_TOKEN" \
  "https://admin.hub.com/ocpi/sender/2.2.1/sessions?date_from=2024-01-27T00:00:00Z&date_to=2024-01-27T23:59:59Z"
```

## Database Schema

### Table: sessions

```sql
CREATE TABLE sessions (
    id VARCHAR(36) PRIMARY KEY,
    country_code VARCHAR(2) NOT NULL,
    party_id VARCHAR(3) NOT NULL,
    location_id VARCHAR(36) NOT NULL,
    evse_uid VARCHAR(36) NOT NULL,
    connector_id VARCHAR(36) NOT NULL,
    meter_id VARCHAR(255),
    auth_id VARCHAR(36) NOT NULL,
    auth_method VARCHAR(20) NOT NULL,
    authorization_reference VARCHAR(36),
    start_date_time TIMESTAMP NOT NULL,
    end_date_time TIMESTAMP,
    kwh DECIMAL(10, 3) NOT NULL DEFAULT 0,
    currency VARCHAR(3) NOT NULL DEFAULT 'VND',
    charging_periods JSONB,
    total_cost_excl_vat DECIMAL(10, 4),
    total_cost_incl_vat DECIMAL(10, 4),
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    cdr_token JSONB NOT NULL,
    last_updated TIMESTAMP NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    cpo_id INTEGER REFERENCES cpos(cpo_id) ON DELETE CASCADE
);
```

### Indexes

- `idx_sessions_cpo`: Performance for CPO queries
- `idx_sessions_party`: Party identifier lookups
- `idx_sessions_location`: Location-based queries
- `idx_sessions_evse`: EVSE-based queries
- `idx_sessions_status`: Status filtering
- `idx_sessions_last_updated`: Date range queries
- `idx_sessions_party_id`: Composite index for party+ID lookups

## Security Considerations

1. **Authentication**: All endpoints require valid OCPI token
2. **Authorization**: Sessions are scoped to CPO (multi-tenancy)
3. **Validation**: Strict input validation using Joi schemas
4. **Party Isolation**: Requests must match session owner's party identifiers
5. **Rate Limiting**: Applied to all routes to prevent abuse

## Performance Optimizations

1. **Database Indexes**: Strategic indexes on frequently queried fields
2. **Pagination**: Default limit of 25, max 100 to prevent large queries
3. **Date Filtering**: Indexed date fields for efficient range queries
4. **JSONB Fields**: PostgreSQL JSONB for flexible nested data with indexing capability
5. **Connection Pooling**: Configured in Sequelize for optimal database connections

## Integration Points

### Related Modules

- **Locations**: Sessions reference location_id, evse_uid, connector_id
- **Tariffs**: Charging periods can reference tariff_id
- **CDRs**: Completed sessions generate Charge Detail Records
- **Credentials**: OCPI token authentication

### External Systems

- **eMSP**: Receives session updates via OCPI push
- **Charging Stations**: Send session data via OCPP
- **Billing System**: Uses total_cost for invoicing

## Troubleshooting

### Common Issues

#### 1. Session not updating

**Symptom**: PATCH returns success but data doesn't change

**Solution**: Check last_updated timestamp - sessions ignore updates with older timestamps

#### 2. Validation errors on PUT

**Symptom**: Status 2001 with field validation errors

**Solution**: Ensure all required fields are present and properly formatted

#### 3. Party mismatch errors

**Symptom**: Status 2001 "Invalid party identifiers"

**Solution**: Verify country_code and party_id in URL match the session owner

## Monitoring and Logging

### Key Metrics

- Session creation rate
- Average session duration
- Energy consumption distribution
- Status transition patterns
- Error rates by endpoint

### Log Events

- Session lifecycle events (created, started, completed)
- Validation failures
- Authorization failures
- Database errors

## Future Enhancements

1. **CDR Generation**: Automatic CDR creation on session completion
2. **Real-time Notifications**: WebSocket support for live session updates
3. **Analytics**: Session statistics and reporting
4. **Cost Calculation**: Automatic tariff-based cost calculation
5. **Session Archival**: Move old completed sessions to archive table

## References

- [OCPI 2.2.1 Specification](https://github.com/ocpi/ocpi)
- [Sessions Module Spec](https://github.com/ocpi/ocpi/blob/release-2.2.1-bugfixes/mod_sessions.asciidoc)
- [OCPI Status Codes](https://github.com/ocpi/ocpi/blob/release-2.2.1-bugfixes/status_codes.asciidoc)
