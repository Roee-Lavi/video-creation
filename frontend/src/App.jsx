import React, { useState } from 'react';
import { Routes, Route } from 'react-router-dom';
import { Container, AppBar, Toolbar, Typography, Box, LinearProgress } from '@mui/material';
import { motion, AnimatePresence } from 'framer-motion';
import VideoScriptForm from './components/VideoScriptFormFixed';
import ScriptPreview from './components/ScriptPreview';
import VideoPlayer from './components/VideoPlayer';
import { useSnackbar } from 'notistack';
import api from './services/api';

function App() {
  const [currentStep, setCurrentStep] = useState(0);
  const [formData, setFormData] = useState({});
  const [scriptData, setScriptData] = useState(null);
  const [jobData, setJobData] = useState(null);
  const [loading, setLoading] = useState(false);
  const { enqueueSnackbar } = useSnackbar();

  const handleFormSubmit = async (data) => {
    setLoading(true);
    try {
      const response = await api.generateScript(data);
      setFormData(data);
      setScriptData(response.data);
      setCurrentStep(1);
      enqueueSnackbar('Script generated successfully!', { variant: 'success' });
    } catch (error) {
      enqueueSnackbar('Failed to generate script. Please try again.', { variant: 'error' });
      console.error('Script generation error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleScriptEdit = async (editedScenes) => {
    if (!scriptData?.scriptId) return;

    setLoading(true);
    try {
      await api.editScript(scriptData.scriptId, editedScenes);
      setScriptData(prev => ({ ...prev, scenes: editedScenes }));
      enqueueSnackbar('Script updated successfully!', { variant: 'success' });
    } catch (error) {
      enqueueSnackbar('Failed to update script.', { variant: 'error' });
      console.error('Script edit error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleScriptApproval = async () => {
    setLoading(true);
    try {
      const characterData = {
        use_uploaded_image: !!formData.characterImageUrl,
        image_url: formData.characterImageUrl || null,
        description: formData.characterDescription || 'Professional presenter'
      };

      const response = await api.triggerVideoGeneration({
        scriptId: scriptData.scriptId,
        scenes: scriptData.scenes,
        characterPrompts: scriptData.characterPrompts || [],
        character: characterData,
        metadata: scriptData.metadata
      });

      setJobData(response.data);
      setCurrentStep(2);
      enqueueSnackbar('Video generation started! This may take 10-40 minutes.', { variant: 'info' });

      pollVideoStatus(response.data.jobId);
    } catch (error) {
      enqueueSnackbar('Failed to start video generation.', { variant: 'error' });
      console.error('Video generation error:', error);
    } finally {
      setLoading(false);
    }
  };

  const pollVideoStatus = async (jobId) => {
    const pollInterval = setInterval(async () => {
      try {
        const response = await api.getJobStatus(jobId);
        const status = response.data.status;

        if (status === 'completed') {
          clearInterval(pollInterval);
          setJobData(response.data);
          enqueueSnackbar('Video generated successfully!', { variant: 'success' });
        } else if (status === 'failed') {
          clearInterval(pollInterval);
          enqueueSnackbar('Video generation failed. Please try again.', { variant: 'error' });
        }
      } catch (error) {
        console.error('Status polling error:', error);
      }
    }, 5000);

    setTimeout(() => clearInterval(pollInterval), 2400000);
  };

  const handleStartOver = () => {
    setCurrentStep(0);
    setFormData({});
    setScriptData(null);
    setJobData(null);
  };

  const renderStep = () => {
    switch (currentStep) {
      case 0:
        return (
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 50 }}
          >
            <VideoScriptForm onSubmit={handleFormSubmit} />
          </motion.div>
        );
      case 1:
        return (
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 50 }}
          >
            <ScriptPreview
              scriptData={scriptData}
              onEdit={handleScriptEdit}
              onApprove={handleScriptApproval}
              onBack={() => setCurrentStep(0)}
            />
          </motion.div>
        );
      case 2:
        return (
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 50 }}
          >
            <VideoPlayer
              jobData={jobData}
              onStartOver={handleStartOver}
            />
          </motion.div>
        );
      default:
        return null;
    }
  };

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      <AppBar position="static" elevation={0} sx={{ bgcolor: 'primary.main' }}>
        <Toolbar>
          <Typography variant="h6" component="div" sx={{ flexGrow: 1, fontWeight: 600 }}>
            AI Video Script Generator
          </Typography>
        </Toolbar>
      </AppBar>

      {loading && <LinearProgress />}

      <Container maxWidth="lg" sx={{ py: 4 }}>
        <AnimatePresence mode="wait">
          {renderStep()}
        </AnimatePresence>
      </Container>
    </Box>
  );
}

export default App;