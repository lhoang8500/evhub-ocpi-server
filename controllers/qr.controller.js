
const qrService = require('../services/qr.service');

/**
 * QR Resolution Controller
 * Handles QR code resolution requests
 */
class QRController {
    /**
     * Resolve QR code to OCPI identifiers
     * POST /api/v1/qr/resolve
     * 
     * Request body:
     * {
     *   "qr_code": "EVBOX-LOC123-EVSE456-CONN1"
     * }
     * 
     * Response:
     * {
     *   "status_code": 1000,
     *   "status_message": "Success",
     *   "data": {
     *     "country_code": "VN",
     *     "party_id": "CPO",
     *     "location_id": "LOC123",
     *     "evse_uid": "EVSE456",
     *     "connector_id": "CONN1",
     *     "cpo_id": 1,
     *     "cpo_name": "Example CPO",
     *     "location_name": "Charging Station A",
     *     "location_address": "123 Main St",
     *     "evse_status": "AVAILABLE",
     *     "connector_standard": "IEC_62196_T2",
     *     "max_electric_power": 22000
     *   },
     *   "timestamp": "2026-02-06T10:30:00Z"
     * }
     */
    async resolveQR(req, res) {
        try {
            const { qr_code } = req.body;
            
            console.log(`[QR   ] 📥 Resolve QR request: ${qr_code}`);
            
            const result = await qrService.resolveQR(qr_code);
            
            return res.status(200).json({
                status_code: 1000,
                status_message: 'Success',
                data: result,
                timestamp: new Date().toISOString()
            });
            
        } catch (error) {
            console.error(`[QR   ] ❌ Resolve QR failed:`, error.message);
            
            // Map error to appropriate HTTP status and message
            const errorMap = {
                'QR_CODE_FORMAT_NOT_RECOGNIZED': {
                    status: 400,
                    code: 2001,
                    message: 'QR code format not recognized. Supported formats: EVBox, ChargePoint, ABB, URL, JSON, delimiter'
                },
                'LOCATION_ID_REQUIRED': {
                    status: 400,
                    code: 2002,
                    message: 'Location ID is required in QR code'
                },
                'LOCATION_NOT_FOUND': {
                    status: 404,
                    code: 2003,
                    message: 'Location not found in database'
                },
                'EVSE_NOT_FOUND': {
                    status: 404,
                    code: 2004,
                    message: 'EVSE not found at specified location'
                },
                'CONNECTOR_NOT_FOUND': {
                    status: 404,
                    code: 2005,
                    message: 'Connector not found at specified EVSE'
                }
            };
            
            const errorInfo = errorMap[error.message] || {
                status: 500,
                code: 3000,
                message: 'Internal server error'
            };
            
            return res.status(errorInfo.status).json({
                status_code: errorInfo.code,
                status_message: errorInfo.message,
                timestamp: new Date().toISOString()
            });
        }
    }
}

module.exports = new QRController();
