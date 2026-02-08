# OCPI Commands Module

## Overview
Commands Module cho phép Hub gửi commands đến CPO để điều khiển charging sessions và EVSEs. Module này implement OCPI 2.2.1 Commands specification với async callback pattern.

## Commands Supported

| Command | Description | Timeout |
|---------|-------------|---------|
| `START_SESSION` | Bắt đầu charging session | 5 minutes |
| `STOP_SESSION` | Dừng charging session đang active | 5 minutes |
| `RESERVE_NOW` | Đặt trước EVSE | 2 minutes |
| `UNLOCK_CONNECTOR` | Mở khóa connector | 1 minute |
| `CANCEL_RESERVATION` | Hủy đặt trước | 1 minute |

## Architecture

### Async Pattern
```
┌─────────┐                    ┌─────────┐
│   Hub   │                    │   CPO   │
└────┬────┘                    └────┬────┘
     │                              │
     │ 1. POST /commands/START_SESSION/:cmd_id
     │──────────────────────────────>│
     │                              │ Create command
     │ 2. HTTP 200 {result:ACCEPTED}│ in database
     │<──────────────────────────────│
     │                              │
     │ Command status: ACCEPTED     │ Process command
     │                              │ asynchronously
     │                              │
     │ 3. POST /ocpi/sender/2.2.1/commands/START_SESSION/:cmd_id
     │<──────────────────────────────│
     │ {result: ACCEPTED}           │
     │                              │
     │ 4. HTTP 200                  │
     │──────────────────────────────>│
     │                              │
     │ Command status: COMPLETED    │
```

## API Endpoints

### Hub Internal API (Hub → CPO)

#### 1. START_SESSION
```http
POST /api/v1/commands/start-session
Content-Type: application/json

{
  "cpo_id": 1,
  "token": {
    "country_code": "VN",
    "party_id": "MSP",
    "uid": "TOKEN123",
    "type": "RFID",
    "contract_id": "CONTRACT-001"
  },
  "location_id": "LOC-001",
  "evse_uid": "EVSE-001",
  "connector_id": "1",
  "authorization_reference": "AUTH-REF-123",
  "callback_url": "https://webhook.example.com/command-result"
}
```

**Response**: (201 Created)
```json
{
  "status_code": 1000,
  "status_message": "Success",
  "data": {
    "id": "cmd-uuid-123",
    "command_type": "START_SESSION",
    "status": "PENDING",
    "request_data": { ... },
    "created_at": "2026-01-28T10:00:00Z",
    "timeout_at": "2026-01-28T10:05:00Z"
  }
}
```

#### 2. STOP_SESSION
```http
POST /api/v1/commands/stop-session
Content-Type: application/json

{
  "cpo_id": 1,
  "session_id": "SESSION-123"
}
```

#### 3. RESERVE_NOW
```http
POST /api/v1/commands/reserve-now
Content-Type: application/json

{
  "cpo_id": 1,
  "token": { ... },
  "expiry_date": "2026-01-28T12:00:00Z",
  "reservation_id": "RES-001",
  "location_id": "LOC-001",
  "evse_uid": "EVSE-001"
}
```

#### 4. UNLOCK_CONNECTOR
```http
POST /api/v1/commands/unlock-connector
Content-Type: application/json

{
  "cpo_id": 1,
  "location_id": "LOC-001",
  "evse_uid": "EVSE-001",
  "connector_id": "1"
}
```

#### 5. CANCEL_RESERVATION
```http
POST /api/v1/commands/cancel-reservation
Content-Type: application/json

{
  "cpo_id": 1,
  "reservation_id": "RES-001"
}
```

#### 6. Get Command Status
```http
GET /api/v1/commands/{command_id}
```

**Response**:
```json
{
  "status_code": 1000,
  "data": {
    "id": "cmd-uuid-123",
    "command_type": "START_SESSION",
    "status": "COMPLETED",
    "result": "ACCEPTED",
    "response_message": "Session started successfully",
    "sent_at": "2026-01-28T10:00:01Z",
    "completed_at": "2026-01-28T10:00:15Z"
  }
}
```

#### 7. List Commands
```http
GET /api/v1/commands?cpo_id=1&status=COMPLETED&limit=50
```

### OCPI Callback (CPO → Hub)

CPO sends async result back to Hub:

```http
POST /ocpi/sender/2.2.1/commands/START_SESSION/{command_id}
Authorization: Token {CREDENTIALS_TOKEN_C}
Content-Type: application/json

{
  "result": "ACCEPTED",
  "message": "Session started successfully"
}
```

**Result Values**:
- `ACCEPTED` - Command executed successfully
- `REJECTED` - Command rejected by CPO
- `FAILED` - Command execution failed
- `TIMEOUT` - Command timed out
- `EVSE_OCCUPIED` - EVSE is occupied
- `EVSE_INOPERATIVE` - EVSE is not operational
- `NOT_SUPPORTED` - Command not supported
- `CANCELED_RESERVATION` - Reservation was canceled
- `UNKNOWN_RESERVATION` - Reservation not found

## Database Schema

```sql
CREATE TABLE commands (
    command_id SERIAL PRIMARY KEY,
    cpo_id INTEGER NOT NULL,
    id VARCHAR(36) UNIQUE NOT NULL,        -- UUID
    command_type VARCHAR(50) NOT NULL,     -- START_SESSION, etc.
    request_data JSONB NOT NULL,
    status VARCHAR(20) DEFAULT 'PENDING',  -- PENDING, SENT, ACCEPTED, COMPLETED, FAILED, TIMEOUT
    result VARCHAR(50),                    -- ACCEPTED, REJECTED, FAILED, etc.
    response_message TEXT,
    response_data JSONB,
    retry_count INTEGER DEFAULT 0,
    sent_at TIMESTAMP,
    completed_at TIMESTAMP,
    timeout_at TIMESTAMP,
    initiated_by VARCHAR(100),
    callback_url VARCHAR(500),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
```

## Status Flow

```
PENDING → SENT → ACCEPTED → COMPLETED
                     ↓
                 REJECTED
                     ↓
                  FAILED
                     ↓
                 TIMEOUT
```

## Implementation Details

### 1. Command Model
- Located: `models/ocpi/command.model.js`
- Tracks all commands with status, retries, timeouts
- Auto-updates `last_updated` on changes

### 2. CPO Client
- Located: `services/http/cpo.client.js`
- HTTP client for calling CPO endpoints
- Handles authentication with `CREDENTIALS_TOKEN_A`
- Timeout and error handling
- Methods: `sendStartSession()`, `sendStopSession()`, etc.

### 3. Commands Service
- Located: `services/ocpi/commands.service.js`
- Business logic for sending commands
- Async execution pattern
- Timeout monitoring
- Callback notification

### 4. Controller
- Located: `controllers/ocpi/commands.controller.js`
- HTTP request handlers
- Validation
- Error handling

## Usage Example

### Sending START_SESSION Command

```javascript
const CommandsService = require('./services/ocpi/commands.service');

// Send START_SESSION to CPO
const command = await CommandsService.sendStartSession(
  cpoId,
  {
    token: {
      country_code: 'VN',
      party_id: 'MSP',
      uid: 'TOKEN123',
      type: 'RFID',
      contract_id: 'CONTRACT-001'
    },
    location_id: 'LOC-001',
    evse_uid: 'EVSE-001',
    connector_id: '1'
  },
  {
    initiated_by: 'admin',
    timeout: 300000, // 5 minutes
    callback_url: 'https://webhook.example.com/result'
  }
);

console.log(`Command created: ${command.id}`);
console.log(`Status: ${command.status}`);

// Check command status later
const status = await CommandsService.getCommand(command.id);
console.log(`Current status: ${status.status}`);
console.log(`Result: ${status.result}`);
```

## Security

1. **Authentication**: Hub uses CPO's `CREDENTIALS_TOKEN_A` to authenticate
2. **Callback Authentication**: CPO must use Hub's `CREDENTIALS_TOKEN_C` for callbacks
3. **CPO Validation**: Only active CPOs can receive commands
4. **Request Validation**: All command data validated against OCPI schemas

## Error Handling

### Network Errors
- Connection refused → Status: FAILED
- Timeout → Status: TIMEOUT
- DNS error → Status: FAILED

### OCPI Errors
- CPO returns 2xxx/3xxx status → Status: REJECTED
- Invalid response → Status: FAILED

### Timeout Handling
- Background job checks `timeout_at` every minute
- Expired commands automatically marked as TIMEOUT

## Timeout Monitoring

Cron job runs every minute:
```javascript
// services/cron.js
async function checkCommandTimeouts() {
  const count = await CommandsService.checkTimeouts();
  console.log(`Timed out ${count} commands`);
}
```

## Testing

Test CPO endpoints using mock server:
```bash
# Start mock CPO server
node test/mock-cpo-server.js

# Send test command
curl -X POST http://localhost:3000/api/v1/commands/start-session \
  -H "Content-Type: application/json" \
  -d '{
    "cpo_id": 1,
    "token": {...},
    "location_id": "LOC-001"
  }'
```

## Future Enhancements

- [ ] Retry logic with exponential backoff
- [ ] Webhook notification for command completion
- [ ] Command queuing for rate limiting
- [ ] Command cancellation endpoint
- [ ] Dashboard for command monitoring

## References

- [OCPI 2.2.1 Commands Module](https://github.com/ocpi/ocpi/blob/2.2.1/mod_commands.asciidoc)
- [Model](../models/ocpi/command.model.js)
- [Service](../services/ocpi/commands.service.js)
- [Controller](../controllers/ocpi/commands.controller.js)
- [CPO Client](../services/http/cpo.client.js)
