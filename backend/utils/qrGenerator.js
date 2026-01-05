const QRCode = require('qrcode');
const crypto = require('crypto');

const SECRET_KEY = process.env.QR_SECRET_KEY || 'acadex-qr-secret-2025';

/**
 * Encrypt QR data for security
 * Uses AES-256-CBC encryption to prevent tampering
 */
function encryptQRData(data) {
  const cipher = crypto.createCipher('aes-256-cbc', SECRET_KEY);
  let encrypted = cipher.update(data, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return encrypted;
}

/**
 * Decrypt QR data
 * Returns null if decryption fails (invalid/tampered QR code)
 */
function decryptQRData(encrypted) {
  try {
    const decipher = crypto.createDecipher('aes-256-cbc', SECRET_KEY);
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  } catch (err) {
    return null;
  }
}

/**
 * Generate QR code for hall ticket
 * Encodes student, exam, and seating information securely
 * @param {Object} data - Hall ticket data
 * @returns {Object} QR code data and base64 image
 */
async function generateHallTicketQR(data) {
  const { studentId, examId, hallId, benchNumber, seatNumber } = data;
  
  // Create QR payload with timestamp for uniqueness
  const timestamp = Date.now();
  const payload = `${studentId}|${examId}|${hallId}|${benchNumber}|${seatNumber}|${timestamp}`;
  
  // Encrypt payload to prevent tampering
  const encryptedPayload = encryptQRData(payload);
  
  // Generate QR code image as base64 data URL
  const qrCodeImage = await QRCode.toDataURL(encryptedPayload, {
    errorCorrectionLevel: 'H', // High error correction
    type: 'image/png',
    width: 300,
    margin: 2
  });
  
  return {
    qrData: encryptedPayload,
    qrCode: qrCodeImage,
    qrCodeUrl: qrCodeImage
  };
}

/**
 * Verify QR code
 * Decrypts and validates QR code data
 * @param {String} encryptedData - Encrypted QR data from scan
 * @returns {Object|null} Decoded data or null if invalid
 */
function verifyQRCode(encryptedData) {
  const decrypted = decryptQRData(encryptedData);
  if (!decrypted) return null;
  
  const parts = decrypted.split('|');
  if (parts.length !== 6) return null;
  
  return {
    studentId: parts[0],
    examId: parts[1],
    hallId: parts[2],
    benchNumber: parseInt(parts[3]),
    seatNumber: parseInt(parts[4]),
    timestamp: parseInt(parts[5])
  };
}

module.exports = {
  generateHallTicketQR,
  verifyQRCode,
  encryptQRData,
  decryptQRData
};
