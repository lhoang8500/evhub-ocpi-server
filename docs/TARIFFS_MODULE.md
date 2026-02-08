# OCPI 2.2.1 Tariffs Module - Implementation Documentation

## Overview

The Tariffs Module allows CPOs to push pricing information to the EVHUB OCPI Hub. Tariffs define how charging sessions are priced, supporting complex pricing structures with multiple components and restrictions.

**Module Type:** Sender Interface (CPO → Hub)  
**OCPI Version:** 2.2.1  
**Implementation Date:** 2026-01-27

---

## Architecture

### Components

```
┌─────────────────────────────────────────────────────────────┐
│                         CPO System                          │
└─────────────────────┬───────────────────────────────────────┘
                      │ HTTPS/JSON
                      │ Authorization: Token {TOKEN_C}
                      │
┌─────────────────────▼───────────────────────────────────────┐
│              EVHUB OCPI Hub - Tariffs Module                │
│                                                             │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐  │
│  │   Routes     │ → │  Controller  │ → │   Service    │  │
│  │ tariffs.route│    │tariffs.ctrl  │    │tariffs.svc   │  │
│  └──────────────┘    └──────────────┘    └──────┬───────┘  │
│                                                  │          │
│  ┌──────────────┐    ┌──────────────┐           │          │
│  │  Validators  │    │    Utils     │           │          │
│  │tariff.schema │    │price.calc    │           │          │
│  └──────────────┘    └──────────────┘           │          │
│                                                  │          │
└──────────────────────────────────────────────────┼──────────┘
                                                   │
┌──────────────────────────────────────────────────▼──────────┐
│                   PostgreSQL Database                       │
│                                                             │
│  ┌───────────────────────┐    ┌────────────────────────┐   │
│  │     Tariffs Table     │ ← │  TariffElements Table  │   │
│  │  - tariff_id (PK)     │    │  - element_id (PK)     │   │
│  │  - cpo_id (FK)        │    │  - tariff_id (FK)      │   │
│  │  - id (OCPI)          │    │  - price_components    │   │
│  │  - country_code       │    │  - restrictions        │   │
│  │  - party_id           │    └────────────────────────┘   │
│  │  - currency           │                                 │
│  │  - type               │                                 │
│  │  - elements (JSONB)   │                                 │
│  └───────────────────────┘                                 │
└─────────────────────────────────────────────────────────────┘
```

---

## API Endpoints

### Base URL
```
/ocpi/sender/2.2.1/tariffs
```

### Authentication
All endpoints require OCPI Token authentication:
```
Authorization: Token {TOKEN_C}
```

### Endpoints

#### 1. GET /tariffs
Get paginated list of tariffs

**Query Parameters:**
- `offset` (integer, optional): Pagination offset (default: 0)
- `limit` (integer, optional): Items per page (default: 50, max: 100)
- `date_from` (string, optional): Filter by last_updated >= date_from (ISO 8601)
- `date_to` (string, optional): Filter by last_updated <= date_to (ISO 8601)

**Response Headers:**
- `X-Total-Count`: Total number of tariffs
- `X-Limit`: Items per page
- `Link`: Pagination links (if applicable)

**Response Body:**
```json
{
  "status_code": 1000,
  "status_message": "Success",
  "timestamp": "2026-01-27T10:30:00Z",
  "data": [
    {
      "country_code": "VN",
      "party_id": "CPO",
      "id": "TARIFF-001",
      "currency": "VND",
      "type": "ADHOC",
      "elements": [...],
      "last_updated": "2026-01-27T10:00:00Z"
    }
  ]
}
```

#### 2. GET /tariffs/:countryCode/:partyId/:tariffId
Get single tariff by ID

**URL Parameters:**
- `countryCode`: ISO 3166-1 alpha-2 country code (must match CPO's country)
- `partyId`: CPO party ID (must match CPO's party_id)
- `tariffId`: Tariff identifier

**Response:** Single Tariff object

#### 3. PUT /tariffs/:countryCode/:partyId/:tariffId
Create or replace a tariff

**Request Body:** Full Tariff object (see Data Model below)

**Response:**
- `201 Created`: New tariff created
- `200 OK`: Existing tariff replaced

#### 4. PATCH /tariffs/:countryCode/:partyId/:tariffId
Partially update a tariff

**Request Body:** Partial Tariff object (only fields to update)

**Response:** `200 OK` with updated Tariff object

#### 5. DELETE /tariffs/:countryCode/:partyId/:tariffId
Delete a tariff

**Response:** `200 OK`

---

## Data Model

### Tariff Object

```json
{
  "country_code": "VN",                    // Required
  "party_id": "CPO",                       // Required
  "id": "TARIFF-001",                      // Required
  "currency": "VND",                       // Required (ISO 4217)
  "type": "ADHOC",                         // Optional: ADHOC | PROFILE
  "tariff_alt_text": [                     // Optional
    {
      "language": "vi",
      "text": "Giá sạc thông thường"
    }
  ],
  "tariff_alt_url": "https://...",         // Optional
  "min_price": {                           // Optional
    "excl_vat": 10000,
    "incl_vat": 11000
  },
  "max_price": {                           // Optional
    "excl_vat": 500000,
    "incl_vat": 550000
  },
  "elements": [                            // Required (min 1)
    {
      "price_components": [
        {
          "type": "ENERGY",                // ENERGY | FLAT | PARKING_TIME | TIME
          "price": 3500.00,
          "vat": 10.0,
          "step_size": 1000                // 1000 Wh = 1 kWh
        }
      ],
      "restrictions": {                    // Optional
        "start_time": "08:00",
        "end_time": "18:00",
        "day_of_week": ["MONDAY", "TUESDAY", ...]
      }
    }
  ],
  "energy_mix": {                          // Optional
    "is_green_energy": true,
    "energy_sources": [...],
    "supplier_name": "Green Energy Co."
  },
  "last_updated": "2026-01-27T10:00:00Z"
}
```

### Price Component Types

| Type | Description | Unit | Step Size Example |
|------|-------------|------|-------------------|
| `ENERGY` | Energy consumed | kWh | 1000 = 1 kWh (in Wh) |
| `FLAT` | One-time fee | - | 1 |
| `PARKING_TIME` | Time not charging | seconds | 300 = 5 minutes |
| `TIME` | Time charging | seconds | 60 = 1 minute |

### Tariff Restrictions

All fields optional. If specified, tariff element only applies when conditions match.

```json
{
  "start_time": "HH:MM",          // Start time of day (UTC)
  "end_time": "HH:MM",            // End time of day (UTC)
  "start_date": "YYYY-MM-DD",     // Start date
  "end_date": "YYYY-MM-DD",       // End date
  "min_kwh": 0.0,                 // Minimum energy (kWh)
  "max_kwh": 100.0,               // Maximum energy (kWh)
  "min_power": 0.0,               // Minimum power (kW)
  "max_power": 50.0,              // Maximum power (kW)
  "min_current": 0.0,             // Minimum current (A)
  "max_current": 32.0,            // Maximum current (A)
  "min_duration": 0,              // Minimum duration (seconds)
  "max_duration": 7200,           // Maximum duration (seconds)
  "day_of_week": ["MONDAY", ...], // Days this applies
  "reservation": "RESERVATION"    // Reservation-related
}
```

---

## Database Schema

### Tariffs Table

```sql
CREATE TABLE "Tariffs" (
    tariff_id SERIAL PRIMARY KEY,
    cpo_id INTEGER NOT NULL REFERENCES "CPOs"(cpo_id),
    
    -- OCPI Identifiers
    id CITEXT NOT NULL,
    country_code VARCHAR(2) NOT NULL,
    party_id VARCHAR(3) NOT NULL,
    
    -- Tariff Info
    currency VARCHAR(3) NOT NULL,
    type VARCHAR(16),
    tariff_alt_text JSONB,
    tariff_alt_url VARCHAR(512),
    min_price JSONB,
    max_price JSONB,
    energy_mix JSONB,
    
    -- Metadata
    last_updated TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(country_code, party_id, id)
);
```

### TariffElements Table

```sql
CREATE TABLE "TariffElements" (
    element_id SERIAL PRIMARY KEY,
    tariff_id INTEGER NOT NULL REFERENCES "Tariffs"(tariff_id),
    
    price_components JSONB NOT NULL,
    restrictions JSONB,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

---

## Usage Examples

### Example 1: Simple Energy-Based Tariff

```bash
curl -X PUT "http://hub.example.com/ocpi/sender/2.2.1/tariffs/VN/CPO/TARIFF-001" \
  -H "Authorization: Token abc123..." \
  -H "Content-Type: application/json" \
  -d '{
    "currency": "VND",
    "elements": [
        {
            "price_components": [
                {
                    "type": "ENERGY",
                    "price": 3500.00,
                    "vat": 10.0,
                    "step_size": 1000
                }
            ]
        }
    ],
    "last_updated": "2026-01-27T10:00:00Z"
}'
```

**Cost Calculation:**
- 10 kWh charged
- Cost = 10 × 3500 = 35,000 VND (excl. VAT)
- VAT = 35,000 × 0.1 = 3,500 VND
- Total = 38,500 VND

### Example 2: Peak/Off-Peak Pricing

```json
{
  "currency": "VND",
  "elements": [
    {
      "price_components": [
        {"type": "ENERGY", "price": 4500, "step_size": 1000}
      ],
      "restrictions": {
        "start_time": "08:00",
        "end_time": "22:00"
      }
    },
    {
      "price_components": [
        {"type": "ENERGY", "price": 2500, "step_size": 1000}
      ],
      "restrictions": {
        "start_time": "22:00",
        "end_time": "08:00"
      }
    }
  ]
}
```

### Example 3: Complex Tariff with Multiple Components

```json
{
  "currency": "VND",
  "elements": [
    {
      "price_components": [
        {
          "type": "FLAT",
          "price": 5000,
          "step_size": 1
        },
        {
          "type": "ENERGY",
          "price": 3500,
          "vat": 10,
          "step_size": 1000
        },
        {
          "type": "TIME",
          "price": 500,
          "vat": 10,
          "step_size": 60
        },
        {
          "type": "PARKING_TIME",
          "price": 2000,
          "vat": 10,
          "step_size": 300
        }
      ]
    }
  ]
}
```

**Cost Calculation:**
- Flat fee: 5,000 VND
- Energy (10 kWh): 10 × 3,500 = 35,000 VND
- Charging time (60 min): 60 × 500 = 30,000 VND
- Parking time (30 min): 6 × 2,000 = 12,000 VND
- Subtotal: 82,000 VND (excl. VAT)
- VAT (10%): 7,700 VND
- Total: 89,700 VND

---

## Price Calculator

The Hub includes a price calculator utility (`utils/price.calculator.js`) that:

1. **Checks restrictions** against session context
2. **Applies matching tariff elements**
3. **Calculates costs** per component type
4. **Enforces min/max price limits**
5. **Returns detailed breakdown**

**Usage in Sessions/CDRs:**

```javascript
const { calculateSessionCost } = require('../utils/price.calculator');

const pricing = calculateSessionCost(tariff, {
    startTime: '2026-01-27T10:00:00Z',
    endTime: '2026-01-27T11:30:00Z',
    energyKwh: 10.5,
    chargingSeconds: 5400,
    parkingSeconds: 0,
    maxPower: 7.4,
    maxCurrent: 32
});

// Result:
// {
//   currency: 'VND',
//   total_cost: { excl_vat: 36750, incl_vat: 40425 },
//   total_vat: 3675,
//   breakdown: [...]
// }
```

---

## Error Handling

### Common Errors

| Status Code | HTTP Status | Description |
|-------------|-------------|-------------|
| 2001 | 400 | Invalid parameters (validation failed) |
| 2002 | 404 | Tariff not found |
| 2003 | 400 | Country code mismatch |
| 2004 | 400 | Party ID mismatch |
| 3000 | 500 | Server error |

### Example Error Response

```json
{
  "status_code": 2001,
  "status_message": "Validation error: currency is required",
  "timestamp": "2026-01-27T10:30:00Z"
}
```

---

## Testing

Run the test script:

```bash
chmod +x docs/TARIFFS_TEST.sh
export HUB_URL=http://localhost:8080
export TOKEN_C=your-token-c-here
./docs/TARIFFS_TEST.sh
```

The script tests:
- ✅ Create energy-based tariff
- ✅ Create time-based tariff
- ✅ Create tariff with restrictions
- ✅ Retrieve single tariff
- ✅ List all tariffs
- ✅ Update tariff (PATCH)
- ✅ Delete tariff
- ✅ Error handling (invalid params)
- ✅ Complex tariff with parking fees

---

## Migration

Apply database migration:

```bash
psql -d evhub_ocpi -f migrations/20260127_create_tariffs_tables.sql
```

Verify tables created:

```sql
SELECT * FROM "Tariffs" LIMIT 1;
SELECT * FROM "TariffElements" LIMIT 1;
```

---

## Security Considerations

1. **Authentication:** All endpoints require valid TOKEN_C
2. **Authorization:** CPO can only manage their own tariffs
3. **Validation:** URL params must match authenticated CPO
4. **Input sanitization:** All inputs validated with Joi schemas
5. **SQL injection:** Protected by Sequelize ORM
6. **Rate limiting:** Applied to all routes

---

## Performance

- **Indexes:** Optimized for CPO queries, OCPI ID lookups
- **Pagination:** Default 50 items, max 100
- **JSONB:** Efficient storage for elements and restrictions
- **Caching:** Consider Redis for frequently accessed tariffs

---

## Next Steps

1. **Apply migration** to production database
2. **Test with real CPO** credentials
3. **Monitor performance** under load
4. **Integrate with Sessions Module** for cost calculation
5. **Implement CDRs Module** to use tariffs for billing

---

## References

- [OCPI 2.2.1 Tariffs Module Spec](https://github.com/ocpi/ocpi/blob/2.2.1/mod_tariffs.asciidoc)
- [ISO 4217 Currency Codes](https://www.iso.org/iso-4217-currency-codes.html)
- [EVHUB OCPI Plan](../Plan.md)

---

**Implementation Status:** ✅ Complete  
**Last Updated:** 2026-01-27
