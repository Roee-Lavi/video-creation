import React, { useState } from 'react';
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
  const [selectedEmotions, setSelectedEmotions] = useState([]);
  const { control, handleSubmit, watch, setValue, getValues, formState: { errors } } = useForm({
    mode: 'onChange',
    defaultValues: {
      brand: '',
      goal: 'awareness',
      targetAudience: '',
      characterOption: 'describe',
      characterDescription: '',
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
    }
  });

  const formValues = watch();

  const validateCurrentStep = () => {
    const values = getValues();
    switch (activeStep) {
      case 0:
        return values.brand && values.goal && values.targetAudience;
      case 1:
        return true; // Character selection is optional
      case 2:
        return values.mainMessage;
      case 3:
        return values.product;
      case 4:
        return true; // Style settings are optional
      default:
        return true;
    }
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

  const handleEmotionToggle = (emotion) => {
    const current = formValues.emotions || [];
    const updated = current.includes(emotion)
      ? current.filter(e => e !== emotion)
      : [...current, emotion];
    setValue('emotions', updated);
  };

  const onFormSubmit = (data) => {
    data.emotions = data.emotions || selectedEmotions;
    onSubmit(data);
  };

  const renderStepContent = () => {
    switch (activeStep) {
      case 0:
        return (
          <Box>
            <Typography variant="h5" gutterBottom>General Context</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Tell us about your brand and campaign objectives
            </Typography>

            <Controller
              name="brand"
              control={control}
              rules={{ required: 'Brand name is required' }}
              render={({ field }) => (
                <TextField
                  {...field}
                  fullWidth
                  label="Brand/Company/Person/Business"
                  placeholder="e.g., TechStartup Inc., John's Coffee Shop"
                  error={!!errors.brand}
                  helperText={errors.brand?.message}
                  sx={{ mb: 3 }}
                />
              )}
            />

            <Controller
              name="goal"
              control={control}
              render={({ field }) => (
                <FormControl fullWidth sx={{ mb: 3 }}>
                  <InputLabel>Main Goal</InputLabel>
                  <Select {...field} label="Main Goal">
                    <MenuItem value="awareness">Brand Awareness</MenuItem>
                    <MenuItem value="sales">Drive Sales</MenuItem>
                    <MenuItem value="branding">Brand Building</MenuItem>
                    <MenuItem value="personal_intro">Personal Introduction</MenuItem>
                  </Select>
                  <FormHelperText>What do you want to achieve with this video?</FormHelperText>
                </FormControl>
              )}
            />

            <Controller
              name="targetAudience"
              control={control}
              rules={{ required: 'Target audience is required' }}
              render={({ field }) => (
                <TextField
                  {...field}
                  fullWidth
                  label="Target Audience"
                  placeholder="e.g., Young professionals (25-35), Families with children, Tech enthusiasts"
                  error={!!errors.targetAudience}
                  helperText={errors.targetAudience?.message || 'Who do you want to reach?'}
                  multiline
                  rows={2}
                />
              )}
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

            <Controller
              name="characterOption"
              control={control}
              render={({ field }) => (
                <FormControl component="fieldset" sx={{ mb: 3 }}>
                  <FormLabel>Character Selection</FormLabel>
                  <RadioGroup {...field}>
                    <FormControlLabel value="upload" control={<Radio />} label="Upload Character Image" />
                    <FormControlLabel value="describe" control={<Radio />} label="Describe Character" />
                    <FormControlLabel value="ai_decide" control={<Radio />} label="Let AI Decide" />
                  </RadioGroup>
                </FormControl>
              )}
            />

            {formValues.characterOption === 'upload' && (
              <Box sx={{ mb: 3 }}>
                <ImageUploader
                  onUpload={(url) => setValue('characterImageUrl', url)}
                  label="Upload Character Image"
                />
              </Box>
            )}

            {formValues.characterOption === 'describe' && (
              <Controller
                name="characterDescription"
                control={control}
                render={({ field }) => (
                  <TextField
                    {...field}
                    fullWidth
                    label="Character Description"
                    placeholder="e.g., Professional woman in business attire, friendly tech expert with glasses"
                    multiline
                    rows={3}
                    sx={{ mb: 3 }}
                  />
                )}
              />
            )}

            <Controller
              name="characterRole"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  fullWidth
                  label="Character Role/Personality"
                  placeholder="e.g., Brand ambassador, Expert advisor, Friendly guide"
                  InputProps={{
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton onClick={() => setValue('characterRole', 'let_ai_decide')}>
                          <AutoAwesome />
                        </IconButton>
                      </InputAdornment>
                    )
                  }}
                />
              )}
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

            <Controller
              name="mainMessage"
              control={control}
              rules={{ required: 'Main message is required' }}
              render={({ field }) => (
                <TextField
                  {...field}
                  fullWidth
                  label="Main Message/Slogan"
                  placeholder="e.g., Innovation meets simplicity, Your success is our mission"
                  error={!!errors.mainMessage}
                  helperText={errors.mainMessage?.message}
                  sx={{ mb: 3 }}
                />
              )}
            />

            <FormControl component="fieldset" sx={{ mb: 3 }}>
              <FormLabel>Emotions to Convey</FormLabel>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1 }}>
                {emotionOptions.map(emotion => (
                  <Chip
                    key={emotion}
                    label={emotion}
                    onClick={() => handleEmotionToggle(emotion)}
                    color={formValues.emotions?.includes(emotion) ? 'primary' : 'default'}
                    variant={formValues.emotions?.includes(emotion) ? 'filled' : 'outlined'}
                  />
                ))}
              </Box>
              <FormHelperText>Select 2-3 emotions that best fit your message</FormHelperText>
            </FormControl>

            <Controller
              name="scriptApproach"
              control={control}
              render={({ field }) => (
                <FormControl component="fieldset" sx={{ mb: 3 }}>
                  <FormLabel>Script Creation</FormLabel>
                  <RadioGroup {...field}>
                    <FormControlLabel value="ai_create" control={<Radio />} label="Let AI Create Script" />
                    <FormControlLabel value="provide" control={<Radio />} label="Provide My Own Script" />
                  </RadioGroup>
                </FormControl>
              )}
            />

            {formValues.scriptApproach === 'provide' && (
              <Controller
                name="customScript"
                control={control}
                render={({ field }) => (
                  <TextField
                    {...field}
                    fullWidth
                    label="Your Script (7 scenes, 8 seconds each)"
                    placeholder="Enter your script here..."
                    multiline
                    rows={6}
                  />
                )}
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

            <Controller
              name="product"
              control={control}
              rules={{ required: 'Product description is required' }}
              render={({ field }) => (
                <TextField
                  {...field}
                  fullWidth
                  label="Product/Service/Idea"
                  placeholder="e.g., Cloud-based project management software, Organic coffee subscription"
                  error={!!errors.product}
                  helperText={errors.product?.message}
                  multiline
                  rows={3}
                  sx={{ mb: 3 }}
                />
              )}
            />

            <Controller
              name="productSceneAppearance"
              control={control}
              render={({ field }) => (
                <FormControl component="fieldset" sx={{ mb: 3 }}>
                  <FormLabel>Product Appearance in Scenes</FormLabel>
                  <RadioGroup {...field}>
                    <FormControlLabel value="all" control={<Radio />} label="All Scenes" />
                    <FormControlLabel value="specific" control={<Radio />} label="Specific Scenes" />
                    <FormControlLabel value="minimal" control={<Radio />} label="Minimal Presence" />
                  </RadioGroup>
                </FormControl>
              )}
            />

            <Box sx={{ mb: 3 }}>
              <Typography variant="body2" sx={{ mb: 1 }}>Product Image/Logo (Optional)</Typography>
              <ImageUploader
                onUpload={(url) => setValue('productImageUrl', url)}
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

            <Controller
              name="brandGuidelinesAvailable"
              control={control}
              render={({ field }) => (
                <FormControlLabel
                  control={<Checkbox {...field} checked={field.value} />}
                  label="I have brand guidelines"
                  sx={{ mb: 2 }}
                />
              )}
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
                        bgcolor: formValues.brandColors,
                        borderRadius: 1,
                        mr: 2
                      }}
                    />
                    {formValues.brandColors}
                  </Button>
                  {showColorPicker && (
                    <Box sx={{ position: 'absolute', zIndex: 2, mt: 1 }}>
                      <SketchPicker
                        color={formValues.brandColors}
                        onChange={(color) => setValue('brandColors', color.hex)}
                      />
                    </Box>
                  )}
                </Box>
              </Grid>

              <Grid item xs={12} sm={6}>
                <Controller
                  name="brandFonts"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      fullWidth
                      label="Brand Fonts"
                      placeholder="e.g., Helvetica, Open Sans"
                    />
                  )}
                />
              </Grid>
            </Grid>

            <Controller
              name="style"
              control={control}
              render={({ field }) => (
                <FormControl fullWidth sx={{ mb: 3 }}>
                  <InputLabel>Video Style</InputLabel>
                  <Select {...field} label="Video Style">
                    {styleOptions.map(option => (
                      <MenuItem key={option.value} value={option.value}>
                        {option.label}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              )}
            />

            <Controller
              name="language"
              control={control}
              render={({ field }) => (
                <FormControl fullWidth>
                  <InputLabel>Script Language</InputLabel>
                  <Select {...field} label="Script Language">
                    {languageOptions.map(option => (
                      <MenuItem key={option.value} value={option.value}>
                        {option.label}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              )}
            />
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
                <Typography variant="body1" sx={{ mb: 2 }}>{formValues.brand}</Typography>

                <Typography variant="subtitle2" color="text.secondary">Goal</Typography>
                <Typography variant="body1" sx={{ mb: 2 }}>{formValues.goal}</Typography>

                <Typography variant="subtitle2" color="text.secondary">Target Audience</Typography>
                <Typography variant="body1" sx={{ mb: 2 }}>{formValues.targetAudience}</Typography>

                <Typography variant="subtitle2" color="text.secondary">Main Message</Typography>
                <Typography variant="body1" sx={{ mb: 2 }}>{formValues.mainMessage}</Typography>

                <Typography variant="subtitle2" color="text.secondary">Style</Typography>
                <Typography variant="body1">{formValues.style}</Typography>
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

        <form onSubmit={handleSubmit(onFormSubmit)}>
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