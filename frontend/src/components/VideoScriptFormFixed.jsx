import React, { useState, useEffect } from 'react';
import {
  Box, Card, CardContent, TextField, Button, Stepper, Step, StepLabel,
  Typography, FormControl, InputLabel, Select, MenuItem, FormHelperText,
  Chip, Radio, RadioGroup, FormControlLabel, FormLabel, Checkbox,
  Grid, IconButton, InputAdornment, Alert
} from '@mui/material';
import {
  CloudUpload, Delete, NavigateNext, NavigateBefore,
  AutoAwesome, Image as ImageIcon
} from '@mui/icons-material';
import { useForm, Controller } from 'react-hook-form';
import { SketchPicker } from 'react-color';
import ImageUploader from './ImageUploader';

const steps = [
  'General Context',
  'Character & Visual',
  'Message & Storyline',
  'Product Details',
  'Style & Branding',
  'Review & Submit'
];

const emotionOptions = [
  'Inspiring', 'Fun', 'Professional', 'Dramatic',
  'Playful', 'Emotional', 'Energetic', 'Calm',
  'Mysterious', 'Confident', 'Warm', 'Bold'
];

const styleOptions = [
  { value: 'cinematic', label: 'Cinematic' },
  { value: 'animated', label: 'Animated' },
  { value: 'minimal', label: 'Minimal' },
  { value: 'playful', label: 'Playful' },
  { value: 'elegant', label: 'Elegant' },
  { value: 'modern', label: 'Modern' },
  { value: 'let_ai_decide', label: 'Let AI Decide' }
];

const languageOptions = [
  { value: 'en', label: 'English' },
  { value: 'es', label: 'Spanish' },
  { value: 'fr', label: 'French' },
  { value: 'de', label: 'German' },
  { value: 'it', label: 'Italian' },
  { value: 'pt', label: 'Portuguese' },
  { value: 'nl', label: 'Dutch' },
  { value: 'ja', label: 'Japanese' },
  { value: 'zh', label: 'Chinese' },
  { value: 'ko', label: 'Korean' }
];

function VideoScriptForm({ onSubmit }) {
  const [activeStep, setActiveStep] = useState(0);
  const [showColorPicker, setShowColorPicker] = useState(false);

  // Separate state for form data to ensure persistence
  const [formData, setFormData] = useState({
    brand: '',
    goal: 'awareness',
    targetAudience: '',
    characterOption: 'describe',
    characterDescription: '',
    characterImageUrl: '',
    characterRole: '',
    mainMessage: '',
    emotions: [],
    scriptApproach: 'ai_create',
    customScript: '',
    product: '',
    productSceneAppearance: 'all',
    productImageUrl: '',
    brandGuidelinesAvailable: false,
    brandColors: '#2563eb',
    brandFonts: '',
    style: 'modern',
    language: 'en'
  });

  const [errors, setErrors] = useState({});

  // Update form field
  const updateField = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
    // Clear error for this field
    if (errors[field]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  const handleEmotionToggle = (emotion) => {
    const current = formData.emotions || [];
    const updated = current.includes(emotion)
      ? current.filter(e => e !== emotion)
      : [...current, emotion];
    updateField('emotions', updated);
  };

  const validateCurrentStep = () => {
    const newErrors = {};

    switch (activeStep) {
      case 0:
        if (!formData.brand) newErrors.brand = 'Brand is required';
        if (!formData.goal) newErrors.goal = 'Goal is required';
        if (!formData.targetAudience) newErrors.targetAudience = 'Target audience is required';
        break;
      case 2:
        if (!formData.mainMessage) newErrors.mainMessage = 'Main message is required';
        break;
      case 3:
        if (!formData.product) newErrors.product = 'Product description is required';
        break;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (activeStep < steps.length - 1) {
      if (validateCurrentStep()) {
        setActiveStep(prev => prev + 1);
      }
    }
  };

  const handleBack = () => {
    if (activeStep > 0) {
      setActiveStep(prev => prev - 1);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (validateCurrentStep()) {
      console.log('Submitting form data:', formData);
      onSubmit(formData);
    }
  };

  // Debug: Log form data changes
  useEffect(() => {
    console.log('Current form data:', formData);
  }, [formData]);

  const renderStepContent = () => {
    switch (activeStep) {
      case 0:
        return (
          <Box>
            <Typography variant="h5" gutterBottom>General Context</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Tell us about your brand and campaign objectives
            </Typography>

            <TextField
              fullWidth
              label="Brand/Company/Person/Business"
              placeholder="e.g., TechStartup Inc., John's Coffee Shop"
              value={formData.brand}
              onChange={(e) => updateField('brand', e.target.value)}
              error={!!errors.brand}
              helperText={errors.brand}
              sx={{ mb: 3 }}
            />

            <FormControl fullWidth sx={{ mb: 3 }}>
              <InputLabel>Main Goal</InputLabel>
              <Select
                value={formData.goal}
                onChange={(e) => updateField('goal', e.target.value)}
                label="Main Goal"
              >
                <MenuItem value="awareness">Brand Awareness</MenuItem>
                <MenuItem value="sales">Drive Sales</MenuItem>
                <MenuItem value="branding">Brand Building</MenuItem>
                <MenuItem value="personal_intro">Personal Introduction</MenuItem>
              </Select>
              <FormHelperText>What do you want to achieve with this video?</FormHelperText>
            </FormControl>

            <TextField
              fullWidth
              label="Target Audience"
              placeholder="e.g., Young professionals (25-35), Families with children, Tech enthusiasts"
              value={formData.targetAudience}
              onChange={(e) => updateField('targetAudience', e.target.value)}
              error={!!errors.targetAudience}
              helperText={errors.targetAudience || 'Who do you want to reach?'}
              multiline
              rows={2}
            />
          </Box>
        );

      case 1:
        return (
          <Box>
            <Typography variant="h5" gutterBottom>Character & Visual Identity</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Define the character that will represent your brand
            </Typography>

            <FormControl component="fieldset" sx={{ mb: 3 }}>
              <FormLabel>Character Selection</FormLabel>
              <RadioGroup
                value={formData.characterOption}
                onChange={(e) => updateField('characterOption', e.target.value)}
              >
                <FormControlLabel value="upload" control={<Radio />} label="Upload Character Image" />
                <FormControlLabel value="describe" control={<Radio />} label="Describe Character" />
                <FormControlLabel value="ai_decide" control={<Radio />} label="Let AI Decide" />
              </RadioGroup>
            </FormControl>

            {formData.characterOption === 'upload' && (
              <Box sx={{ mb: 3 }}>
                <ImageUploader
                  onUpload={(url) => updateField('characterImageUrl', url)}
                  label="Upload Character Image"
                />
              </Box>
            )}

            {formData.characterOption === 'describe' && (
              <TextField
                fullWidth
                label="Character Description"
                placeholder="e.g., Professional woman in business attire, friendly tech expert with glasses"
                value={formData.characterDescription}
                onChange={(e) => updateField('characterDescription', e.target.value)}
                multiline
                rows={3}
                sx={{ mb: 3 }}
              />
            )}

            <TextField
              fullWidth
              label="Character Role/Personality"
              placeholder="e.g., Brand ambassador, Expert advisor, Friendly guide"
              value={formData.characterRole}
              onChange={(e) => updateField('characterRole', e.target.value)}
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton onClick={() => updateField('characterRole', 'let_ai_decide')}>
                      <AutoAwesome />
                    </IconButton>
                  </InputAdornment>
                )
              }}
            />
          </Box>
        );

      case 2:
        return (
          <Box>
            <Typography variant="h5" gutterBottom>Message & Storyline</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Craft your core message and emotional tone
            </Typography>

            <TextField
              fullWidth
              label="Main Message/Slogan"
              placeholder="e.g., Innovation meets simplicity, Your success is our mission"
              value={formData.mainMessage || ''}
              onChange={(e) => updateField('mainMessage', e.target.value)}
              error={!!errors.mainMessage}
              helperText={errors.mainMessage}
              sx={{ mb: 3 }}
            />

            <FormControl component="fieldset" sx={{ mb: 3 }}>
              <FormLabel>Emotions to Convey</FormLabel>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1 }}>
                {emotionOptions.map(emotion => (
                  <Chip
                    key={emotion}
                    label={emotion}
                    onClick={() => handleEmotionToggle(emotion)}
                    color={formData.emotions?.includes(emotion) ? 'primary' : 'default'}
                    variant={formData.emotions?.includes(emotion) ? 'filled' : 'outlined'}
                  />
                ))}
              </Box>
              <FormHelperText>Select 2-3 emotions that best fit your message</FormHelperText>
            </FormControl>

            <FormControl component="fieldset" sx={{ mb: 3 }}>
              <FormLabel>Script Creation</FormLabel>
              <RadioGroup
                value={formData.scriptApproach}
                onChange={(e) => updateField('scriptApproach', e.target.value)}
              >
                <FormControlLabel value="ai_create" control={<Radio />} label="Let AI Create Script" />
                <FormControlLabel value="provide" control={<Radio />} label="Provide My Own Script" />
              </RadioGroup>
            </FormControl>

            {formData.scriptApproach === 'provide' && (
              <TextField
                fullWidth
                label="Your Script (7 scenes, 8 seconds each)"
                placeholder="Enter your script here..."
                value={formData.customScript}
                onChange={(e) => updateField('customScript', e.target.value)}
                multiline
                rows={6}
              />
            )}
          </Box>
        );

      case 3:
        return (
          <Box>
            <Typography variant="h5" gutterBottom>Product/Service Details</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Describe what you're promoting
            </Typography>

            <TextField
              fullWidth
              label="Product/Service/Idea"
              placeholder="e.g., Cloud-based project management software, Organic coffee subscription"
              value={formData.product || ''}
              onChange={(e) => updateField('product', e.target.value)}
              error={!!errors.product}
              helperText={errors.product}
              multiline
              rows={3}
              sx={{ mb: 3 }}
            />

            <FormControl component="fieldset" sx={{ mb: 3 }}>
              <FormLabel>Product Appearance in Scenes</FormLabel>
              <RadioGroup
                value={formData.productSceneAppearance}
                onChange={(e) => updateField('productSceneAppearance', e.target.value)}
              >
                <FormControlLabel value="all" control={<Radio />} label="All Scenes" />
                <FormControlLabel value="specific" control={<Radio />} label="Specific Scenes" />
                <FormControlLabel value="minimal" control={<Radio />} label="Minimal Presence" />
              </RadioGroup>
            </FormControl>

            <Box sx={{ mb: 3 }}>
              <Typography variant="body2" sx={{ mb: 1 }}>Product Image/Logo (Optional)</Typography>
              <ImageUploader
                onUpload={(url) => updateField('productImageUrl', url)}
                label="Upload Product Image or Logo"
                icon={<ImageIcon />}
              />
            </Box>
          </Box>
        );

      case 4:
        return (
          <Box>
            <Typography variant="h5" gutterBottom>Style & Branding</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Define your visual style and brand elements
            </Typography>

            <FormControlLabel
              control={
                <Checkbox
                  checked={formData.brandGuidelinesAvailable}
                  onChange={(e) => updateField('brandGuidelinesAvailable', e.target.checked)}
                />
              }
              label="I have brand guidelines"
              sx={{ mb: 2 }}
            />

            <Grid container spacing={2} sx={{ mb: 3 }}>
              <Grid item xs={12} sm={6}>
                <Typography variant="body2" sx={{ mb: 1 }}>Brand Colors</Typography>
                <Box sx={{ position: 'relative' }}>
                  <Button
                    variant="outlined"
                    fullWidth
                    onClick={() => setShowColorPicker(!showColorPicker)}
                    sx={{
                      justifyContent: 'flex-start',
                      textTransform: 'none'
                    }}
                  >
                    <Box
                      sx={{
                        width: 24,
                        height: 24,
                        bgcolor: formData.brandColors,
                        borderRadius: 1,
                        mr: 2
                      }}
                    />
                    {formData.brandColors}
                  </Button>
                  {showColorPicker && (
                    <Box sx={{ position: 'absolute', zIndex: 2, mt: 1 }}>
                      <SketchPicker
                        color={formData.brandColors}
                        onChange={(color) => updateField('brandColors', color.hex)}
                      />
                    </Box>
                  )}
                </Box>
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Brand Fonts"
                  placeholder="e.g., Helvetica, Open Sans"
                  value={formData.brandFonts}
                  onChange={(e) => updateField('brandFonts', e.target.value)}
                />
              </Grid>
            </Grid>

            <FormControl fullWidth sx={{ mb: 3 }}>
              <InputLabel>Video Style</InputLabel>
              <Select
                value={formData.style}
                onChange={(e) => updateField('style', e.target.value)}
                label="Video Style"
              >
                {styleOptions.map(option => (
                  <MenuItem key={option.value} value={option.value}>
                    {option.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl fullWidth>
              <InputLabel>Script Language</InputLabel>
              <Select
                value={formData.language}
                onChange={(e) => updateField('language', e.target.value)}
                label="Script Language"
              >
                {languageOptions.map(option => (
                  <MenuItem key={option.value} value={option.value}>
                    {option.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>
        );

      case 5:
        return (
          <Box>
            <Typography variant="h5" gutterBottom>Review & Submit</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Review your inputs before generating the script
            </Typography>

            <Alert severity="info" sx={{ mb: 3 }}>
              Your AI-generated script will be ready in seconds. You'll be able to review and edit it before creating the video.
            </Alert>

            <Card variant="outlined" sx={{ mb: 2 }}>
              <CardContent>
                <Typography variant="subtitle2" color="text.secondary">Brand</Typography>
                <Typography variant="body1" sx={{ mb: 2 }}>{formData.brand || 'Not specified'}</Typography>

                <Typography variant="subtitle2" color="text.secondary">Goal</Typography>
                <Typography variant="body1" sx={{ mb: 2 }}>{formData.goal || 'Not specified'}</Typography>

                <Typography variant="subtitle2" color="text.secondary">Target Audience</Typography>
                <Typography variant="body1" sx={{ mb: 2 }}>{formData.targetAudience || 'Not specified'}</Typography>

                <Typography variant="subtitle2" color="text.secondary">Main Message</Typography>
                <Typography variant="body1" sx={{ mb: 2 }}>{formData.mainMessage || 'Not specified'}</Typography>

                <Typography variant="subtitle2" color="text.secondary">Product/Service</Typography>
                <Typography variant="body1" sx={{ mb: 2 }}>{formData.product || 'Not specified'}</Typography>

                <Typography variant="subtitle2" color="text.secondary">Style</Typography>
                <Typography variant="body1">{formData.style || 'Not specified'}</Typography>
              </CardContent>
            </Card>
          </Box>
        );

      default:
        return null;
    }
  };

  return (
    <Card elevation={0}>
      <CardContent sx={{ p: 4 }}>
        <Stepper activeStep={activeStep} sx={{ mb: 4 }}>
          {steps.map((label) => (
            <Step key={label}>
              <StepLabel>{label}</StepLabel>
            </Step>
          ))}
        </Stepper>

        <form onSubmit={handleSubmit}>
          {renderStepContent()}

          <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 4 }}>
            <Button
              onClick={handleBack}
              disabled={activeStep === 0}
              startIcon={<NavigateBefore />}
            >
              Back
            </Button>

            {activeStep === steps.length - 1 ? (
              <Button
                type="submit"
                variant="contained"
                size="large"
                sx={{ px: 4 }}
              >
                Generate Script
              </Button>
            ) : (
              <Button
                onClick={handleNext}
                variant="contained"
                endIcon={<NavigateNext />}
              >
                Next
              </Button>
            )}
          </Box>
        </form>
      </CardContent>
    </Card>
  );
}

export default VideoScriptForm;