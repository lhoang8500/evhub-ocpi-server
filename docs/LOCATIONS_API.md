# OCPI Locations Module - API Documentation

## Overview

The OCPI Locations Module allows CPOs to publish their charging locations, EVSEs (Electric Vehicle Supply Equipment), and connectors to the EVHUB Hub.

**OCPI Version**: 2.2.1  
**Base URL**: `/ocpi/sender/2.2.1/locations`  
**Interface**: Sender (CPO → Hub, Hub as Receiver)  
**URL Format**: `/ocpi/sender/2.2.1/locations/{country_code}/{party_id}/{location_id}`

---

## Data Hierarchy

```
Location (charging site)
  └── EVSE (charging point)
      └── Connector (physical plug)
```

**Key Concepts:**
- **Location**: Physical site with one or more charging points (address, coordinates, facilities)
- **EVSE**: Individual charging equipment unit with unique identifier
- **Connector**: Physical connector on an EVSE (Type 2, CCS, CHAdeMO, etc.)

**ID Structure:**
- **Hub Internal IDs**: `location_id`, `evse_id`, `connector_id` (INTEGER, auto-increment PK)
- **OCPI Identifiers**:
  - Location: `id` (STRING, unique per CPO)
  - EVSE: `uid` (STRING, unique per CPO) + `evse_id` (STRING, optional ISO-IEC-15118 compliant)
  - Connector: `id` (STRING, unique per EVSE)

**Database vs OCPI Mapping:**
- DB `evse_id` (INTEGER PK) ≠ OCPI `evse_id` (STRING, optional)
- DB `evse_id_cpo` → OCPI `evse_id` field in request/response

---

## Authentication

All requests require OCPI Token authentication using **TOKEN_C** (operational token provided by Hub during credentials exchange).

**Header:**
```
Authorization: Token <base64_encoded_token_c>
```

---

## URL Parameter Requirements

**⚠️ IMPORTANT**: All URLs must include `{country_code}` and `{party_id}` that **MUST match** your authenticated CPO credentials.

**URL Parameters:**
- `country_code` (string, 2 chars, uppercase): ISO 3166-1 alpha-2 country code (e.g., "VN", "TH", "SG")
- `party_id` (string, 3 chars, uppercase): CPO party identifier (e.g., "CPO", "ABC", "XYZ")

**Validation:**
- Hub validates that `country_code` and `party_id` in URL match the authenticated CPO
- If mismatch: HTTP 400 with OCPI status code 2001 (Invalid/missing parameters)

**Example:**
- ✅ Correct: If authenticated as `VN/CPO`, use `/ocpi/sender/2.2.1/locations/VN/CPO/...`
- ❌ Wrong: Using `/ocpi/sender/2.2.1/locations/TH/ABC/...` → Will be rejected

---

## Endpoints

### 1. List Locations

**GET** `/ocpi/sender/2.2.1/locations/{country_code}/{party_id}`

Get all locations for authenticated CPO with pagination.

**URL Parameters:**
- `country_code` (string, 2 chars): ISO 3166-1 alpha-2 country code (e.g., "VN")
- `party_id` (string, 3 chars): CPO party identifier (must match authenticated credentials)

**Query Parameters:**
- `offset` (integer, optional): Pagination offset (default: 0)
- `limit` (integer, optional): Number of results per page (default: 100, max: 1000)
- `date_from` (datetime, optional): Filter locations updated after this date (ISO 8601)
- `date_to` (datetime, optional): Filter locations updated before this date (ISO 8601)

**Response Headers:**
- `X-Total-Count`: Total number of locations
- `X-Limit`: Applied limit

**Example Request:**
```bash
curl -X GET "https://hub.hub.com/ocpi/sender/2.2.1/locations/VN/CPO?offset=0&limit=10" \
  -H "Authorization: Token $(echo -n 'your-token-c' | base64)"
```

**Response (200 OK):**
```json
{
  "data": [
    {
      "country_code": "VN",
      "party_id": "CPO",
      "id": "LOC001",
      "publish": true,
      "name": "EVHUB Central Station",
      "address": "123 Nguyen Hue",
      "city": "Ho Chi Minh City",
      "postal_code": "700000",
      "country": "VNM",
      "coordinates": {
        "latitude": "10.7769",
        "longitude": "106.7009"
      },
      "evses": [
        {
          "uid": "EVSE001",
          "status": "AVAILABLE",
          "connectors": [
            {
              "id": "1",
              "standard": "IEC_62196_T2",
              "format": "SOCKET",
              "power_type": "AC_3_PHASE",
              "max_voltage": 400,
              "max_amperage": 32,
              "last_updated": "2026-01-27T10:30:00Z"
            }
          ],
          "last_updated": "2026-01-27T10:30:00Z"
        }
      ],
      "time_zone": "Asia/Ho_Chi_Minh",
      "last_updated": "2026-01-27T10:30:00Z"
    }
  ],
  "status_code": 1000,
  "status_message": "Success",
  "timestamp": "2026-01-27T10:35:00Z"
}
```

---

### 2. Get Single Location

**GET** `/ocpi/sender/2.2.1/locations/{country_code}/{party_id}/{location_id}`

Get details of a specific location including all EVSEs and connectors.

**URL Parameters:**
- `country_code` (string, 2 chars): ISO 3166-1 alpha-2 country code (e.g., "VN")
- `party_id` (string, 3 chars): CPO party identifier
- `locationId` (string, max 36 chars): OCPI Location ID (unique per CPO)

**Example Request:**
```bash
curl -X GET "https://hub.hub.com/ocpi/sender/2.2.1/locations/VN/CPO/LOC001" \
  -H "Authorization: Token $(echo -n 'your-token-c' | base64)"
```

**Response (200 OK):**
```json
{
  "data": {
    "country_code": "VN",
    "party_id": "CPO",
    "id": "LOC001",
    "publish": true,
    "name": "EVHUB Central Station",
    "address": "123 Nguyen Hue",
    "city": "Ho Chi Minh City",
    "postal_code": "700000",
    "state": "Ho Chi Minh",
    "country": "VNM",
    "coordinates": {
      "latitude": "10.7769",
      "longitude": "106.7009"
    },
    "parking_type": "PARKING_LOT",
    "evses": [],
    "operator": {
      "name": "EVHUB Corporation"
    },
    "facilities": ["HOTEL", "RESTAURANT"],
    "time_zone": "Asia/Ho_Chi_Minh",
    "opening_times": {
      "twentyfourseven": true
    },
    "charging_when_closed": true,
    "last_updated": "2026-01-27T10:30:00Z"
  },
  "status_code": 1000,
  "status_message": "Success",
  "timestamp": "2026-01-27T10:35:00Z"
}
```

---

### 3. Create/Update Location (PUT)

**PUT** `/ocpi/sender/2.2.1/locations/{country_code}/{party_id}/{location_id}`

Create new location or fully replace existing one. Includes all EVSEs and connectors.

**URL Parameters:**
- `country_code`, `party_id`, `location_id`: Same as above

**Request Body:**
```json
{
  "publish": true,
  "name": "EVHUB Central Station",
  "address": "123 Nguyen Hue",
  "city": "Ho Chi Minh City",
  "postal_code": "700000",
  "state": "Ho Chi Minh",
  "country": "VNM",
  "coordinates": {
    "latitude": "10.7769",
    "longitude": "106.7009"
  },
  "parking_type": "PARKING_LOT",
  "operator": {
    "name": "EVHUB Corporation",
    "website": "https://evhub.vn"
  },
  "facilities": ["HOTEL", "RESTAURANT", "WIFI"],
  "time_zone": "Asia/Ho_Chi_Minh",
  "opening_times": {
    "twentyfourseven": true
  },
  "charging_when_closed": true,
  "images": [
    {
      "url": "https://evhub.vn/images/loc001.jpg",
      "category": "LOCATION",
      "type": "jpeg",
      "width": 1920,
      "height": 1080
    }
  ],
  "evses": [
    {
      "uid": "EVSE001",
      "status": "AVAILABLE",
      "capabilities": ["CHARGING_PROFILE_CAPABLE", "REMOTE_START_STOP_CAPABLE"],
      "connectors": [
        {
          "id": "1",
          "standard": "IEC_62196_T2",
          "format": "SOCKET",
          "power_type": "AC_3_PHASE",
          "max_voltage": 400,
          "max_amperage": 32,
          "max_electric_power": 22000,
          "tariff_ids": ["TARIFF_AC"]
        }
      ]
    }
  ]
}
```

**Example Request:**
```bash
curl -X PUT "https://hub.hub.com/ocpi/sender/2.2.1/locations/VN/CPO/LOC001" \
  -H "Authorization: Token $(echo -n 'your-token-c' | base64)" \
  -H "Content-Type: application/json" \
  -d '{
    "publish": true,
    "name": "EVHUB Central Station",
    "address": "123 Nguyen Hue",
    "city": "Ho Chi Minh City",
    "postal_code": "700000",
    "country": "VNM",
    "coordinates": {
      "latitude": "10.7769",
      "longitude": "106.7009"
    },
    "time_zone": "Asia/Ho_Chi_Minh"
  }'
```

**Response (200 OK):**
```json
{
  "data": {
    "country_code": "VN",
    "party_id": "CPO",
    "id": "LOC001",
    "publish": true,
    "name": "EVHUB Central Station",
    "address": "123 Nguyen Hue",
    "city": "Ho Chi Minh City",
    "postal_code": "700000",
    "country": "VNM",
    "coordinates": {
      "latitude": "10.7769",
      "longitude": "106.7009"
    },
    "evses": [],
    "time_zone": "Asia/Ho_Chi_Minh",
    "last_updated": "2026-01-27T10:40:00Z"
  },
  "status_code": 1000,
  "status_message": "Location saved successfully",
  "timestamp": "2026-01-27T10:40:00Z"
}
```

---

### 4. Partially Update Location (PATCH)

**PATCH** `/ocpi/2.2.1/locations/:locationId`

Update specific fields of existing location without affecting other fields.

**Path Parameters:**
- `locationId` (string): OCPI Location ID

**Request Body (partial):**
```json
{
  "name": "EVHUB Central Station - Updated",
  "opening_times": {
    "twentyfourseven": false,
    "regular_hours": [
      {
        "weekday": 1,
        "period_begin": "08:00",
        "period_end": "20:00"
      }
    ]
  }
}
```

**Example Request:**
```bash
curl -X PATCH "https://hub.hub.com/ocpi/sender/2.2.1/locations/VN/CPO/LOC001" \
  -H "Authorization: Token $(echo -n 'your-token-c' | base64)" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "EVHUB Central Station - Updated"
  }'
```

**Response (200 OK):**
```json
{
  "data": {
    "country_code": "VN",
    "party_id": "CPO",
    "id": "LOC001",
    "name": "EVHUB Central Station - Updated",
    "address": "123 Nguyen Hue",
    "city": "Ho Chi Minh City",
    "last_updated": "2026-01-27T10:45:00Z"
  },
  "status_code": 1000,
  "status_message": "Location updated successfully",
  "timestamp": "2026-01-27T10:45:00Z"
}
```

---

### 5. Get Single EVSE

**GET** `/ocpi/2.2.1/locations/:locationId/:evseUid`

Get details of a specific EVSE within a location.

**Path Parameters:**
- `locationId` (string): OCPI Location ID
- `evseUid` (string): OCPI EVSE UID (unique within location)

**Example Request:**
```bash
curl -X GET "https://hub.hub.com/ocpi/sender/2.2.1/locations/VN/CPO/LOC001/EVSE001" \
  -H "Authorization: Token $(echo -n 'your-token-c' | base64)"
```

**Response (200 OK):**
```json
{
  "data": {
    "uid": "EVSE001",
    "status": "AVAILABLE",
    "capabilities": ["CHARGING_PROFILE_CAPABLE", "REMOTE_START_STOP_CAPABLE"],
    "connectors": [
      {
        "id": "1",
        "standard": "IEC_62196_T2",
        "format": "SOCKET",
        "power_type": "AC_3_PHASE",
        "max_voltage": 400,
        "max_amperage": 32,
        "last_updated": "2026-01-27T10:30:00Z"
      }
    ],
    "last_updated": "2026-01-27T10:30:00Z"
  },
  "status_code": 1000,
  "status_message": "Success",
  "timestamp": "2026-01-27T10:50:00Z"
}
```

---

### 6. Create/Update EVSE (PUT)

**PUT** `/ocpi/2.2.1/locations/:locationId/:evseUid`

Create new EVSE or fully replace existing one within a location.

**Path Parameters:**
- `locationId` (string): OCPI Location ID
- `evseUid` (string): OCPI EVSE UID

**Request Body:**
```json
{
  "evse_id": "VN*CPO*EVSE001",
  "status": "AVAILABLE",
  "capabilities": [
    "CHARGING_PROFILE_CAPABLE",
    "REMOTE_START_STOP_CAPABLE",
    "RFID_READER"
  ],
  "physical_reference": "A1",
  "floor_level": "0",
  "parking_restrictions": ["EV_ONLY"],
  "images": [
    {
      "url": "https://evhub.vn/images/evse001.jpg",
      "category": "CHARGER",
      "type": "jpeg"
    }
  ],
  "connectors": [
    {
      "id": "1",
      "standard": "IEC_62196_T2",
      "format": "SOCKET",
      "power_type": "AC_3_PHASE",
      "max_voltage": 400,
      "max_amperage": 32,
      "max_electric_power": 22000,
      "tariff_ids": ["TARIFF_AC_22KW"]
    },
    {
      "id": "2",
      "standard": "IEC_62196_T2_COMBO",
      "format": "CABLE",
      "power_type": "DC",
      "max_voltage": 500,
      "max_amperage": 100,
      "max_electric_power": 50000,
      "tariff_ids": ["TARIFF_DC_50KW"]
    }
  ]
}
```

**Example Request:**
```bash
curl -X PUT "https://hub.hub.com/ocpi/sender/2.2.1/locations/VN/CPO/LOC001/EVSE001" \
  -H "Authorization: Token $(echo -n 'your-token-c' | base64)" \
  -H "Content-Type: application/json" \
  -d '{
    "status": "AVAILABLE",
    "capabilities": ["REMOTE_START_STOP_CAPABLE"],
    "connectors": [
      {
        "id": "1",
        "standard": "IEC_62196_T2",
        "format": "SOCKET",
        "power_type": "AC_3_PHASE",
        "max_voltage": 400,
        "max_amperage": 32
      }
    ]
  }'
```

**Response (200 OK):**
```json
{
  "data": {
    "uid": "EVSE001",
    "status": "AVAILABLE",
    "capabilities": ["REMOTE_START_STOP_CAPABLE"],
    "connectors": [
      {
        "id": "1",
        "standard": "IEC_62196_T2",
        "format": "SOCKET",
        "power_type": "AC_3_PHASE",
        "max_voltage": 400,
        "max_amperage": 32,
        "last_updated": "2026-01-27T11:00:00Z"
      }
    ],
    "last_updated": "2026-01-27T11:00:00Z"
  },
  "status_code": 1000,
  "status_message": "EVSE saved successfully",
  "timestamp": "2026-01-27T11:00:00Z"
}
```

---

### 7. Partially Update EVSE (PATCH)

**PATCH** `/ocpi/2.2.1/locations/:locationId/:evseUid`

Update specific fields of existing EVSE.

**Path Parameters:**
- `locationId` (string): OCPI Location ID
- `evseUid` (string): OCPI EVSE UID

**Request Body (partial):**
```json
{
  "status": "CHARGING"
}
```

**Example Request:**
```bash
curl -X PATCH "https://hub.hub.com/ocpi/sender/2.2.1/locations/VN/CPO/LOC001/EVSE001" \
  -H "Authorization: Token $(echo -n 'your-token-c' | base64)" \
  -H "Content-Type: application/json" \
  -d '{
    "status": "CHARGING"
  }'
```

**Response (200 OK):**
```json
{
  "data": {
    "uid": "EVSE001",
    "status": "CHARGING",
    "last_updated": "2026-01-27T11:05:00Z"
  },
  "status_code": 1000,
  "status_message": "EVSE updated successfully",
  "timestamp": "2026-01-27T11:05:00Z"
}
```

---

### 8. Get Single Connector

**GET** `/ocpi/2.2.1/locations/:locationId/:evseUid/:connectorId`

Get details of a specific connector.

**Path Parameters:**
- `locationId` (string): OCPI Location ID
- `evseUid` (string): OCPI EVSE UID
- `connectorId` (string): OCPI Connector ID (e.g. "1", "2")

**Example Request:**
```bash
curl -X GET "https://hub.hub.com/ocpi/sender/2.2.1/locations/VN/CPO/LOC001/EVSE001/1" \
  -H "Authorization: Token $(echo -n 'your-token-c' | base64)"
```

**Response (200 OK):**
```json
{
  "data": {
    "id": "1",
    "standard": "IEC_62196_T2",
    "format": "SOCKET",
    "power_type": "AC_3_PHASE",
    "max_voltage": 400,
    "max_amperage": 32,
    "max_electric_power": 22000,
    "tariff_ids": ["TARIFF_AC_22KW"],
    "last_updated": "2026-01-27T11:00:00Z"
  },
  "status_code": 1000,
  "status_message": "Success",
  "timestamp": "2026-01-27T11:10:00Z"
}
```

---

### 9. Create/Update Connector (PUT)

**PUT** `/ocpi/sender/2.2.1/locations/{country_code}/{party_id}/{location_id}/{evse_uid}/{connector_id}`

Create a new connector or fully replace an existing one.

**URL Parameters:**
- Same as above

**Path Parameters:**
- `locationId` (string): OCPI Location ID
- `evseUid` (string): OCPI EVSE UID
- `connectorId` (string): OCPI Connector ID

**Request Body:**
```json
{
  "standard": "IEC_62196_T2",
  "format": "SOCKET",
  "power_type": "AC_3_PHASE",
  "max_voltage": 400,
  "max_amperage": 32,
  "max_electric_power": 22000,
  "tariff_ids": ["TARIFF_AC_22KW"],
  "terms_and_conditions": "https://evhub.vn/terms"
}
```

**Example Request:**
```bash
curl -X PUT "https://hub.hub.com/ocpi/sender/2.2.1/locations/VN/CPO/LOC001/EVSE001/1" \
  -H "Authorization: Token $(echo -n 'your-token-c' | base64)" \
  -H "Content-Type: application/json" \
  -d '{
    "standard": "IEC_62196_T2",
    "format": "SOCKET",
    "power_type": "AC_3_PHASE",
    "max_voltage": 400,
    "max_amperage": 32,
    "max_electric_power": 22000
  }'
```

**Response (200 OK):**
```json
{
  "data": {
    "id": "1",
    "standard": "IEC_62196_T2",
    "format": "SOCKET",
    "power_type": "AC_3_PHASE",
    "max_voltage": 400,
    "max_amperage": 32,
    "max_electric_power": 22000,
    "last_updated": "2026-01-27T11:15:00Z"
  },
  "status_code": 1000,
  "status_message": "Connector saved successfully",
  "timestamp": "2026-01-27T11:15:00Z"
}
```

---

### 10. Partially Update Connector (PATCH)

**PATCH** `/ocpi/2.2.1/locations/:locationId/:evseUid/:connectorId`

Update specific fields of existing connector.

**Path Parameters:**
- `locationId` (string): OCPI Location ID
- `evseUid` (string): OCPI EVSE UID
- `connectorId` (string): OCPI Connector ID

**Request Body (partial):**
```json
{
  "max_amperage": 16
}
```

**Example Request:**
```bash
curl -X PATCH "https://hub.hub.com/ocpi/sender/2.2.1/locations/VN/CPO/LOC001/EVSE001/1" \
  -H "Authorization: Token $(echo -n 'your-token-c' | base64)" \
  -H "Content-Type: application/json" \
  -d '{
    "max_amperage": 16
  }'
```

**Response (200 OK):**
```json
{
  "data": {
    "id": "1",
    "standard": "IEC_62196_T2",
    "format": "SOCKET",
    "power_type": "AC_3_PHASE",
    "max_voltage": 400,
    "max_amperage": 16,
    "max_electric_power": 11000,
    "last_updated": "2026-01-27T11:20:00Z"
  },
  "status_code": 1000,
  "status_message": "Connector updated successfully",
  "timestamp": "2026-01-27T11:20:00Z"
}
```

---

## Complete Workflow Example

### Scenario: Create a complete charging location with 2 EVSEs

**Step 1: Create Location with nested EVSEs and Connectors**

```bash
curl -X PUT "https://hub.hub.com/ocpi/sender/2.2.1/locations/VN/CPO/LOC_DOWNTOWN" \
  -H "Authorization: Token $(echo -n 'your-token-c' | base64)" \
  -H "Content-Type: application/json" \
  -d '{
    "publish": true,
    "name": "Downtown Charging Hub",
    "address": "456 Le Loi Street",
    "city": "Ho Chi Minh City",
    "postal_code": "700000",
    "country": "VNM",
    "coordinates": {
      "latitude": "10.7756",
      "longitude": "106.7019"
    },
    "parking_type": "PARKING_GARAGE",
    "operator": {
      "name": "EVHUB Corporation",
      "website": "https://evhub.vn"
    },
    "facilities": ["MALL", "RESTAURANT", "WIFI"],
    "time_zone": "Asia/Ho_Chi_Minh",
    "opening_times": {
      "twentyfourseven": true
    },
    "charging_when_closed": true,
    "evses": [
      {
        "uid": "EVSE_FAST_01",
        "status": "AVAILABLE",
        "capabilities": [
          "CHARGING_PROFILE_CAPABLE",
          "REMOTE_START_STOP_CAPABLE",
          "RFID_READER"
        ],
        "physical_reference": "Bay A1",
        "floor_level": "B1",
        "connectors": [
          {
            "id": "1",
            "standard": "IEC_62196_T2_COMBO",
            "format": "CABLE",
            "power_type": "DC",
            "max_voltage": 500,
            "max_amperage": 100,
            "max_electric_power": 50000,
            "tariff_ids": ["TARIFF_DC_50KW"]
          }
        ]
      },
      {
        "uid": "EVSE_AC_01",
        "status": "AVAILABLE",
        "capabilities": [
          "REMOTE_START_STOP_CAPABLE"
        ],
        "physical_reference": "Bay A2",
        "floor_level": "B1",
        "connectors": [
          {
            "id": "1",
            "standard": "IEC_62196_T2",
            "format": "SOCKET",
            "power_type": "AC_3_PHASE",
            "max_voltage": 400,
            "max_amperage": 32,
            "max_electric_power": 22000,
            "tariff_ids": ["TARIFF_AC_22KW"]
          },
          {
            "id": "2",
            "standard": "IEC_62196_T2",
            "format": "SOCKET",
            "power_type": "AC_3_PHASE",
            "max_voltage": 400,
            "max_amperage": 32,
            "max_electric_power": 22000,
            "tariff_ids": ["TARIFF_AC_22KW"]
          }
        ]
      }
    ]
  }'
```

**Step 2: Update EVSE status to CHARGING**

```bash
curl -X PATCH "https://hub.hub.com/ocpi/sender/2.2.1/locations/VN/CPO/LOC_DOWNTOWN/EVSE_FAST_01" \
  -H "Authorization: Token $(echo -n 'your-token-c' | base64)" \
  -H "Content-Type: application/json" \
  -d '{
    "status": "CHARGING"
  }'
```

**Step 3: Add new connector to existing EVSE**

```bash
curl -X PUT "https://hub.hub.com/ocpi/sender/2.2.1/locations/VN/CPO/LOC_DOWNTOWN/EVSE_AC_01/3" \
  -H "Authorization: Token $(echo -n 'your-token-c' | base64)" \
  -H "Content-Type: application/json" \
  -d '{
    "standard": "CHADEMO",
    "format": "CABLE",
    "power_type": "DC",
    "max_voltage": 500,
    "max_amperage": 125,
    "max_electric_power": 62500,
    "tariff_ids": ["TARIFF_DC_CHADEMO"]
  }'
```

---

## Data Types Reference

### Connector Standards
- `CHADEMO`
- `IEC_62196_T1` (Type 1 / SAE J1772)
- `IEC_62196_T1_COMBO` (CCS Type 1)
- `IEC_62196_T2` (Type 2 / Mennekes)
- `IEC_62196_T2_COMBO` (CCS Type 2)
- `IEC_62196_T3A`
- `IEC_62196_T3C`
- `DOMESTIC_A` through `DOMESTIC_J`
- `TESLA_R`, `TESLA_S`

### EVSE Status
- `AVAILABLE` - Available for charging
- `BLOCKED` - Blocked by non-EV
- `CHARGING` - Currently charging
- `INOPERATIVE` - Temporarily unavailable
- `OUTOFORDER` - Out of service
- `PLANNED` - Not yet operational
- `REMOVED` - Permanently removed
- `RESERVED` - Reserved for specific user
- `UNKNOWN` - Status unknown

### Power Types
- `AC_1_PHASE` - Single phase AC
- `AC_3_PHASE` - Three phase AC
- `DC` - Direct current

### Connector Formats
- `SOCKET` - Socket where EV brings cable
- `CABLE` - Connector with attached cable

### Parking Types
- `ALONG_MOTORWAY`
- `PARKING_GARAGE`
- `PARKING_LOT`
- `ON_DRIVEWAY`
- `UNDERGROUND_GARAGE`
- `ON_STREET`

### Facilities
- `HOTEL`, `RESTAURANT`, `CAFE`, `MALL`, `SUPERMARKET`
- `SPORT`, `RECREATION_AREA`, `NATURE`, `MUSEUM`
- `BUS_STOP`, `TAXI_STAND`, `TRAIN_STATION`, `AIRPORT`
- `CARPOOL_PARKING`, `FUEL_STATION`, `WIFI`

---

## Error Codes

| Code | Description |
|------|-------------|
| 1000 | Success |
| 2001 | Invalid or missing parameters |
| 2003 | Unauthorized (invalid token) |
| 3000 | Generic server error |

---

## Best Practices

1. **Always include coordinates**: Required for location mapping
2. **Use ISO 8601 timestamps**: `last_updated` field format
3. **Set proper EVSE status**: Update status in real-time for accurate availability
4. **Include tariff_ids**: Link connectors to pricing information
5. **Use PUT for full updates**: When replacing entire location/EVSE/connector
6. **Use PATCH for status changes**: More efficient for real-time updates
7. **Publish flag**: Set to `false` for private/test locations

---

## Support

For integration support:
- Email: support@hub.com
- Documentation: https://hub.hub.com/docs
- OCPI Spec: https://github.com/ocpi/ocpi
