# CDR Location Structure (OCPI 2.2.1-d2)

## Overview
Trong CDR (Charge Detail Record), trường `cdr_location` là một JSONB object chứa snapshot hoàn chỉnh của thông tin location, EVSE và connector tại thời điểm charging session diễn ra.

## Cấu trúc cdr_location

### Required Fields (*)

| Field | Type | Description | Example |
|-------|------|-------------|---------|
| `id` * | string(36) | Location identifier | `"LOC-001"` |
| `address` * | string(45) | Street address | `"123 Nguyen Hue"` |
| `city` * | string(45) | City name | `"Ho Chi Minh City"` |
| `country` * | string(3) | ISO 3166-1 alpha-3 country code | `"VNM"` |
| `coordinates` * | object | Geographic coordinates | `{latitude: 10.7769, longitude: 106.7009}` |
| `evse_uid` * | string(36) | EVSE unique identifier | `"EVSE-001"` |
| `connector_id` * | string(36) | Connector identifier | `"1"` |

### Optional Fields

| Field | Type | Description | Example |
|-------|------|-------------|---------|
| `name` | string(255) | Location name | `"EV Hub Station 1"` |
| `postal_code` | string(10) | Postal/ZIP code | `"700000"` |
| `evse_id` | string(48) | EVSE ID in eMA format | `"VN*EVG*E001"` |
| `connector_standard` | enum | Connector standard type | `"IEC_62196_T2"` |
| `connector_format` | enum | Socket or Cable | `"SOCKET"` or `"CABLE"` |
| `connector_power_type` | enum | Power type | `"AC_3_PHASE"` or `"DC"` |

## Connector Standard Types

Valid values for `connector_standard`:
- `CHADEMO`
- `CHAOJI`
- `DOMESTIC_A` through `DOMESTIC_L`
- `GBT_AC`, `GBT_DC`
- `IEC_60309_2_single_16`, `IEC_60309_2_three_16`, `IEC_60309_2_three_32`, `IEC_60309_2_three_64`
- `IEC_62196_T1`, `IEC_62196_T1_COMBO`
- `IEC_62196_T2`, `IEC_62196_T2_COMBO` (most common in Europe/Asia)
- `IEC_62196_T3A`, `IEC_62196_T3C`
- `NEMA_5_20`, `NEMA_6_30`, `NEMA_6_50`, `NEMA_10_30`, `NEMA_10_50`, `NEMA_14_30`, `NEMA_14_50`
- `PANTOGRAPH_BOTTOM_UP`, `PANTOGRAPH_TOP_DOWN`
- `TESLA_R`, `TESLA_S`

## Connector Format

- `SOCKET` - Fixed socket on the EVSE
- `CABLE` - Attached cable from the EVSE

## Connector Power Type

- `AC_1_PHASE` - Single phase AC
- `AC_2_PHASE` - Two phase AC (rare)
- `AC_2_PHASE_SPLIT` - Split phase AC
- `AC_3_PHASE` - Three phase AC (common in commercial)
- `DC` - Direct current (fast charging)

## Example cdr_location Object

```json
{
  "id": "LOC-001",
  "name": "EV Hub Station 1",
  "address": "123 Nguyen Hue",
  "city": "Ho Chi Minh City",
  "postal_code": "700000",
  "country": "VNM",
  "coordinates": {
    "latitude": 10.7769,
    "longitude": 106.7009
  },
  "evse_uid": "EVSE-001",
  "evse_id": "VN*EVG*E001",
  "connector_id": "1",
  "connector_standard": "IEC_62196_T2",
  "connector_format": "SOCKET",
  "connector_power_type": "AC_3_PHASE"
}
```

## Validation Rules

1. **Required validation** - Controller validates 7 required fields:
   - `id`, `address`, `city`, `country`, `coordinates`, `evse_uid`, `connector_id`

2. **Coordinates validation** - Must contain both `latitude` and `longitude`

3. **Enum validation** - `connector_standard`, `connector_format`, `connector_power_type` must match predefined values if provided

4. **String length** - Each field has maximum length constraint (see table above)

5. **Immutability** - Once CDR is created, `cdr_location` cannot be modified (CDRs are immutable)

## Why Snapshot?

`cdr_location` là một **snapshot** tại thời điểm charging:
- Location có thể thay đổi thông tin sau này (địa chỉ, tên)
- EVSE có thể được di chuyển, nâng cấp, hoặc thay thế
- Connector có thể được thay đổi hoặc nâng cấp
- CDR cần lưu trữ chính xác thông tin tại thời điểm giao dịch xảy ra

Do đó, tất cả thông tin location/EVSE/connector được **copy** vào CDR, không phải reference.

## Implementation Notes

1. **Database**: Stored as JSONB in PostgreSQL (efficient indexing and querying)
2. **Model**: Sequelize DataTypes.JSONB
3. **Validation**: Joi schema with detailed validation rules
4. **Controller**: Manual validation for required fields before Sequelize save

## See Also

- [OCPI 2.2.1 CDR Module Spec](https://github.com/ocpi/ocpi/blob/2.2.1/mod_cdrs.asciidoc)
- [CDRs Module Implementation](../services/ocpi/cdrs.service.js)
- [CDR Validation Schema](../validators/ocpi/cdr.schema.js)
