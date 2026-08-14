const AWS = require('aws-sdk');

const s3 = new AWS.S3({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION || 'us-east-1'
});

const BUCKET_NAME = process.env.S3_BUCKET_NAME || 'kopias';

// Subir archivo a S3
const uploadBufferToS3 = async (buffer, folderPath, fileName) => {
  try {
    const params = {
      Bucket: BUCKET_NAME,
      Key: `${folderPath}/${fileName}`,
      Body: buffer,
      ContentType: 'image/jpeg'
    };
    const result = await s3.upload(params).promise();
    console.log(`✅ Foto subida a S3: ${result.Location}`);
    return result.Location;
  } catch (error) {
    console.error('❌ Error subiendo a S3:', error);
    throw error;
  }
};

// Generar Pre-signed URL (como n8n)
const getSignedUrl = (key, expires = 3600) => {
  try {
    const params = {
      Bucket: BUCKET_NAME,
      Key: key,
      Expires: expires
    };
    const url = s3.getSignedUrl('getObject', params);
    console.log(`🔑 Pre-signed URL generada para: ${key}`);
    return url;
  } catch (error) {
    console.error('❌ Error generando Pre-signed URL:', error);
    throw error;
  }
};

module.exports = { uploadBufferToS3, getSignedUrl };
