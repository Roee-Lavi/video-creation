import React, { useState } from 'react';
import {
  Box, Card, CardContent, Typography, Button, IconButton,
  Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Chip, Grid, Divider, Alert, Tabs, Tab, Paper
} from '@mui/material';
import {
  Edit, Check, Close, NavigateBefore, PlayArrow,
  AutoFixHigh, Refresh, Visibility, Person, Groups
} from '@mui/icons-material';
import MDEditor from '@uiw/react-md-editor';
import { motion } from 'framer-motion';

function ScriptPreview({ scriptData, onEdit, onApprove, onBack }) {
  const [editMode, setEditMode] = useState(false);
  const [editingScene, setEditingScene] = useState(null);
  const [editedScenes, setEditedScenes] = useState(scriptData?.scenes || []);
  const [selectedTab, setSelectedTab] = useState(0);

  const handleSceneEdit = (sceneIndex) => {
    setEditingScene(sceneIndex);
    setEditMode(true);
  };

  const handleSceneSave = (sceneIndex, newContent) => {
    const updated = [...editedScenes];
    updated[sceneIndex] = {
      ...updated[sceneIndex],
      script: newContent
    };
    setEditedScenes(updated);
    setEditMode(false);
    setEditingScene(null);
  };

  const handleSaveAllChanges = () => {
    onEdit(editedScenes);
  };

  const handleApprove = () => {
    onApprove();
  };

  const renderSceneCard = (scene, index) => (
    <motion.div
      key={scene.scene_number}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
    >
      <Card
        sx={{
          mb: 2,
          border: '1px solid',
          borderColor: editingScene === index ? 'primary.main' : 'divider',
          transition: 'all 0.3s'
        }}
      >
        <CardContent>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Chip
                label={`Scene ${scene.scene_number}`}
                color="primary"
                size="small"
              />
              <Typography variant="caption" color="text.secondary">
                Duration: {scene.duration}s
              </Typography>
              {scene.characters && (
                <Chip
                  label={scene.characters}
                  icon={<Person />}
                  size="small"
                  variant="outlined"
                  color="secondary"
                />
              )}
            </Box>
            <IconButton
              onClick={() => handleSceneEdit(index)}
              size="small"
              color="primary"
            >
              <Edit />
            </IconButton>
          </Box>

          {scene.context && (
            <Alert severity="info" sx={{ mb: 2 }} icon={<Visibility />}>
              <Typography variant="caption">
                <strong>VEO 3 Context:</strong> {scene.context}
              </Typography>
            </Alert>
          )}

          <Box sx={{
            p: 2,
            bgcolor: 'grey.50',
            borderRadius: 1,
            minHeight: 120,
            whiteSpace: 'pre-wrap'
          }}>
            <Typography variant="body2" component="div">
              {scene.script.split('**').map((part, i) => {
                if (i % 2 === 1) {
                  return <strong key={i}>{part}</strong>;
                }
                return part;
              })}
            </Typography>
          </Box>
        </CardContent>
      </Card>
    </motion.div>
  );

  return (
    <Box>
      <Card elevation={0} sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h4" gutterBottom>
            Your Generated Script
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Review and edit your 7-scene video script before proceeding
          </Typography>

          <Alert severity="info" sx={{ mb: 3 }}>
            Each scene is designed for 8 seconds of video content. Total duration: 56 seconds.
          </Alert>

          <Box sx={{ display: 'flex', gap: 1, mb: 3 }}>
            <Chip label={scriptData?.metadata?.brand} />
            <Chip label={scriptData?.metadata?.goal} variant="outlined" />
            <Chip label={scriptData?.metadata?.style} color="secondary" variant="outlined" />
            <Chip label={`${scriptData?.metadata?.language?.toUpperCase()}`} size="small" />
          </Box>

          <Tabs value={selectedTab} onChange={(e, v) => setSelectedTab(v)} sx={{ mb: 3 }}>
            <Tab label="All Scenes" icon={<Visibility />} />
            <Tab label="Characters" icon={<Groups />} />
            <Tab label="Scene Flow" icon={<PlayArrow />} />
          </Tabs>

          {selectedTab === 0 ? (
            <Box>
              {editedScenes.map((scene, index) => renderSceneCard(scene, index))}
            </Box>
          ) : selectedTab === 1 ? (
            <Box>
              <Typography variant="h6" gutterBottom sx={{ mb: 3 }}>
                Character Prompts for Image Generation
              </Typography>
              {scriptData?.characterPrompts && scriptData.characterPrompts.length > 0 ? (
                <Grid container spacing={2}>
                  {scriptData.characterPrompts.map((character, index) => (
                    <Grid item xs={12} md={6} key={character.id || index}>
                      <Paper sx={{ p: 3, height: '100%' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                          <Person color="primary" />
                          <Typography variant="h6">
                            {character.name}
                          </Typography>
                        </Box>

                        <Typography variant="body2" color="text.secondary" gutterBottom>
                          <strong>Image Generation Prompt:</strong>
                        </Typography>
                        <Box sx={{ p: 2, bgcolor: 'grey.50', borderRadius: 1, mb: 2 }}>
                          <Typography variant="body2">
                            {character.imagePrompt}
                          </Typography>
                        </Box>

                        {character.purpose && (
                          <>
                            <Typography variant="body2" color="text.secondary" gutterBottom>
                              <strong>Narrative Purpose:</strong>
                            </Typography>
                            <Typography variant="body2" sx={{ mb: 2 }}>
                              {character.purpose}
                            </Typography>
                          </>
                        )}

                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                          <Typography variant="caption" color="text.secondary">
                            Appears in scenes:
                          </Typography>
                          {editedScenes.map((scene, sIndex) => {
                            const appearsInScene = scene.characters?.includes(character.name) ||
                                                   scene.script?.includes(character.name);
                            return appearsInScene ? (
                              <Chip
                                key={sIndex}
                                label={`Scene ${scene.scene_number}`}
                                size="small"
                                color="primary"
                                variant="outlined"
                              />
                            ) : null;
                          }).filter(Boolean)}
                        </Box>
                      </Paper>
                    </Grid>
                  ))}
                </Grid>
              ) : (
                <Alert severity="info">
                  No character prompts generated. Using default character settings.
                </Alert>
              )}
            </Box>
          ) : (
            <Box sx={{ p: 3, bgcolor: 'grey.50', borderRadius: 2 }}>
              <Typography variant="h6" gutterBottom>Scene Flow Overview</Typography>
              <Grid container spacing={2}>
                {editedScenes.map((scene, index) => (
                  <Grid item xs={12} key={index}>
                    <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2 }}>
                      <Box
                        sx={{
                          width: 40,
                          height: 40,
                          borderRadius: '50%',
                          bgcolor: 'primary.main',
                          color: 'white',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0
                        }}
                      >
                        {scene.scene_number}
                      </Box>
                      <Box flex={1}>
                        <Typography variant="subtitle2" gutterBottom>
                          {scene.script.substring(0, 100)}...
                        </Typography>
                        <Typography variant="caption" color="text.secondary" display="block">
                          {scene.duration} seconds
                        </Typography>
                        {scene.characters && (
                          <Box sx={{ mt: 1 }}>
                            <Chip
                              label={scene.characters}
                              size="small"
                              icon={<Person />}
                              variant="outlined"
                              color="secondary"
                            />
                          </Box>
                        )}
                      </Box>
                    </Box>
                    {index < editedScenes.length - 1 && (
                      <Divider sx={{ my: 2, ml: 7 }} />
                    )}
                  </Grid>
                ))}
              </Grid>
            </Box>
          )}

          <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 4 }}>
            <Button
              variant="outlined"
              startIcon={<NavigateBefore />}
              onClick={onBack}
            >
              Back to Form
            </Button>

            <Box sx={{ display: 'flex', gap: 2 }}>
              <Button
                variant="outlined"
                startIcon={<Refresh />}
                onClick={() => setEditedScenes(scriptData?.scenes || [])}
              >
                Reset Changes
              </Button>
              <Button
                variant="contained"
                startIcon={<Check />}
                onClick={handleApprove}
                size="large"
              >
                Approve & Generate Video
              </Button>
            </Box>
          </Box>
        </CardContent>
      </Card>

      <Dialog
        open={editMode}
        onClose={() => setEditMode(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          Edit Scene {editingScene !== null ? editingScene + 1 : ''}
        </DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2 }}>
            <MDEditor
              value={editingScene !== null ? editedScenes[editingScene]?.script : ''}
              onChange={(value) => {
                if (editingScene !== null) {
                  const updated = [...editedScenes];
                  updated[editingScene] = {
                    ...updated[editingScene],
                    script: value || ''
                  };
                  setEditedScenes(updated);
                }
              }}
              preview="edit"
              height={300}
            />
          </Box>
          <Alert severity="warning" sx={{ mt: 2 }}>
            Remember: Each scene should be exactly 8 seconds of content
          </Alert>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditMode(false)}>
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={() => {
              setEditMode(false);
              setEditingScene(null);
              handleSaveAllChanges();
            }}
          >
            Save Changes
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default ScriptPreview;