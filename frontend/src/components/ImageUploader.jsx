import React, { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { Box, Typography, IconButton, CircularProgress } from '@mui/material';
import { CloudUpload, Delete, CheckCircle } from '@mui/icons-material';
import api from '../services/api';
import { useSnackbar } from 'notistack';

function ImageUploader({ onUpload, label = 'Upload Image', icon = <CloudUpload /> }) {
  const [uploading, setUploading] = useState(false);
  const [uploadedUrl, setUploadedUrl] = useState(null);
  const [preview, setPreview] = useState(null);
  const { enqueueSnackbar } = useSnackbar();

  const onDrop = useCallback(async (acceptedFiles) => {
    if (acceptedFiles.length === 0) return;

    const file = acceptedFiles[0];
    setUploading(true);

    const reader = new FileReader();
    reader.onload = () => {
      setPreview(reader.result);
    };
    reader.readAsDataURL(file);

    try {
      const formData = new FormData();
      formData.append('image', file);

      const response = await api.uploadImage(formData);
      setUploadedUrl(response.data.imageUrl);
      onUpload(response.data.imageUrl);
      enqueueSnackbar('Image uploaded successfully!', { variant: 'success' });
    } catch (error) {
      enqueueSnackbar('Failed to upload image', { variant: 'error' });
      console.error('Upload error:', error);
      setPreview(null);
    } finally {
      setUploading(false);
    }
  }, [onUpload, enqueueSnackbar]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png', '.webp']
    },
    maxSize: 10485760,
    multiple: false
  });

  const handleRemove = () => {
    setPreview(null);
    setUploadedUrl(null);
    onUpload(null);
  };

  if (preview) {
    return (
      <Box sx={{ position: 'relative', display: 'inline-block' }}>
        <Box
          sx={{
            width: 200,
            height: 200,
            borderRadius: 2,
            overflow: 'hidden',
            position: 'relative',
            border: '2px solid',
            borderColor: 'success.main'
          }}
        >
          <img
            src={preview}
            alt="Uploaded"
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover'
            }}
          />
          {uploadedUrl && (
            <Box
              sx={{
                position: 'absolute',
                top: 8,
                right: 8,
                bgcolor: 'success.main',
                borderRadius: '50%',
                p: 0.5
              }}
            >
              <CheckCircle sx={{ color: 'white', fontSize: 20 }} />
            </Box>
          )}
        </Box>
        <IconButton
          onClick={handleRemove}
          sx={{
            position: 'absolute',
            top: -8,
            right: -8,
            bgcolor: 'background.paper',
            boxShadow: 2,
            '&:hover': {
              bgcolor: 'error.light',
              color: 'white'
            }
          }}
          size="small"
        >
          <Delete />
        </IconButton>
      </Box>
    );
  }

  return (
    <Box
      {...getRootProps()}
      sx={{
        border: '2px dashed',
        borderColor: isDragActive ? 'primary.main' : 'divider',
        borderRadius: 2,
        p: 3,
        textAlign: 'center',
        cursor: 'pointer',
        transition: 'all 0.3s',
        bgcolor: isDragActive ? 'action.hover' : 'background.paper',
        '&:hover': {
          borderColor: 'primary.main',
          bgcolor: 'action.hover'
        }
      }}
    >
      <input {...getInputProps()} />
      {uploading ? (
        <CircularProgress size={40} />
      ) : (
        <>
          <Box sx={{ fontSize: 48, color: 'primary.main', mb: 1 }}>
            {icon}
          </Box>
          <Typography variant="body1" gutterBottom>
            {label}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Drag & drop or click to select
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Max size: 10MB (JPG, PNG, WebP)
          </Typography>
        </>
      )}
    </Box>
  );
}

export default ImageUploader;