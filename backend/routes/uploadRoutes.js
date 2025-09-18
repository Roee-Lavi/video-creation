const express = require('express');
const path = require('path');
const fs = require('fs').promises;
const { v4: uuidv4 } = require('uuid');
const logger = require('../utils/logger');

const router = express.Router();

const allowedTypes = (process.env.ALLOWED_IMAGE_TYPES || 'image/jpeg,image/png,image/webp').split(',');
const maxFileSize = parseInt(process.env.MAX_FILE_SIZE) || 10485760;

router.post('/image', async (req, res) => {
  try {
    if (!req.files || !req.files.image) {
      return res.status(400).json({
        success: false,
        error: 'No image file uploaded'
      });
    }

    const imageFile = req.files.image;

    if (!allowedTypes.includes(imageFile.mimetype)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid file type',
        allowedTypes
      });
    }

    if (imageFile.size > maxFileSize) {
      return res.status(400).json({
        success: false,
        error: 'File too large',
        maxSize: `${maxFileSize / 1024 / 1024}MB`
      });
    }

    const fileExtension = path.extname(imageFile.name);
    const fileName = `${uuidv4()}${fileExtension}`;
    const uploadPath = path.join(__dirname, '..', 'static', fileName);

    await fs.mkdir(path.dirname(uploadPath), { recursive: true });

    await imageFile.mv(uploadPath);

    const imageUrl = `${process.env.STATIC_URL || 'http://localhost:5000/static'}/${fileName}`;

    logger.info(`Image uploaded successfully: ${fileName}`);

    res.json({
      success: true,
      fileName,
      imageUrl,
      size: imageFile.size,
      mimeType: imageFile.mimetype
    });

  } catch (error) {
    logger.error('Image upload error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to upload image',
      message: error.message
    });
  }
});

router.post('/logo', async (req, res) => {
  try {
    if (!req.files || !req.files.logo) {
      return res.status(400).json({
        success: false,
        error: 'No logo file uploaded'
      });
    }

    const logoFile = req.files.logo;

    if (!allowedTypes.includes(logoFile.mimetype)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid file type',
        allowedTypes
      });
    }

    if (logoFile.size > maxFileSize) {
      return res.status(400).json({
        success: false,
        error: 'File too large',
        maxSize: `${maxFileSize / 1024 / 1024}MB`
      });
    }

    const fileExtension = path.extname(logoFile.name);
    const fileName = `logo-${uuidv4()}${fileExtension}`;
    const uploadPath = path.join(__dirname, '..', 'static', fileName);

    await fs.mkdir(path.dirname(uploadPath), { recursive: true });

    await logoFile.mv(uploadPath);

    const logoUrl = `${process.env.STATIC_URL || 'http://localhost:5000/static'}/${fileName}`;

    logger.info(`Logo uploaded successfully: ${fileName}`);

    res.json({
      success: true,
      fileName,
      logoUrl,
      size: logoFile.size,
      mimeType: logoFile.mimetype
    });

  } catch (error) {
    logger.error('Logo upload error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to upload logo',
      message: error.message
    });
  }
});

router.post('/brand-guidelines', async (req, res) => {
  try {
    if (!req.files || !req.files.guidelines) {
      return res.status(400).json({
        success: false,
        error: 'No guidelines file uploaded'
      });
    }

    const guidelinesFile = req.files.guidelines;

    const allowedDocs = ['application/pdf', 'application/msword',
                        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];

    if (!allowedDocs.includes(guidelinesFile.mimetype)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid file type',
        allowedTypes: allowedDocs
      });
    }

    const fileExtension = path.extname(guidelinesFile.name);
    const fileName = `guidelines-${uuidv4()}${fileExtension}`;
    const uploadPath = path.join(__dirname, '..', 'uploads', fileName);

    await fs.mkdir(path.dirname(uploadPath), { recursive: true });

    await guidelinesFile.mv(uploadPath);

    logger.info(`Brand guidelines uploaded successfully: ${fileName}`);

    res.json({
      success: true,
      fileName,
      size: guidelinesFile.size,
      mimeType: guidelinesFile.mimetype
    });

  } catch (error) {
    logger.error('Guidelines upload error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to upload brand guidelines',
      message: error.message
    });
  }
});

router.delete('/:fileName', async (req, res) => {
  try {
    const { fileName } = req.params;

    const safeName = path.basename(fileName);
    const staticPath = path.join(__dirname, '..', 'static', safeName);
    const uploadPath = path.join(__dirname, '..', 'uploads', safeName);

    try {
      await fs.unlink(staticPath);
      logger.info(`Deleted file from static: ${safeName}`);
    } catch (err) {
      try {
        await fs.unlink(uploadPath);
        logger.info(`Deleted file from uploads: ${safeName}`);
      } catch (err2) {
        return res.status(404).json({
          success: false,
          error: 'File not found'
        });
      }
    }

    res.json({
      success: true,
      message: 'File deleted successfully'
    });

  } catch (error) {
    logger.error('File deletion error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete file',
      message: error.message
    });
  }
});

module.exports = router;