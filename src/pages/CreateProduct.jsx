// src/pages/CreateProduct.jsx
import React, { useState, useRef } from 'react';
import {
  Box,
  Container,
  Typography,
  Button,
  TextField,
  FormControl,
  FormLabel,
  RadioGroup,
  FormControlLabel,
  Radio,
  InputLabel,
  Select,
  MenuItem,
  OutlinedInput,
  Chip,
  IconButton,
  Paper,
  Grid,
  useTheme,
  alpha,
} from '@mui/material';
import {
  Add as AddIcon,
  Remove as RemoveIcon,
  CloudUpload,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { useAuth } from '../AuthContext';
import { productAPI } from '../services/api';

const CreateProduct = () => {
  const theme = useTheme();
  const navigate = useNavigate();
  const { user } = useAuth();
  const fileInputRef = useRef(null);
  
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    type: 'physical',
    crypto: 'ETH',
    sizes: ['S', 'M', 'L', 'XL'],
    colors: ['#000000', '#FFFFFF', '#FF0000', '#0000FF'],
    stock: 0,
    tags: [],
    images: [],
  });
  
  const [errors, setErrors] = useState({});
  
  const createProductMutation = useMutation({
    mutationFn: productAPI.create,
    onSuccess: (data) => {
      console.log('Product created:', data);
      navigate('/products');
    },
  });

  const handleInputChange = (field) => (e) => {
    const value = e.target.value;
    setFormData(prev => ({
      ...prev,
      [field]: value,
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

  const handleTypeChange = (event) => {
    const type = event.target.value;
    setFormData(prev => ({
      ...prev,
      type,
    }));
  };

  const handleImageUpload = (event) => {
    const files = Array.from(event.target.files);
    
    files.forEach(file => {
      if (!file.type.startsWith('image/')) {
        return;
      }
      
      if (file.size > 5 * 1024 * 1024) {
        return;
      }
      
      const reader = new FileReader();
      reader.onload = (e) => {
        const imageId = Date.now() + Math.random();
        const imageData = {
          id: imageId,
          file: file,
          url: e.target.result,
        };
        
        setFormData(prev => ({
          ...prev,
          images: [...prev.images, imageData],
        }));
      };
      reader.readAsDataURL(file);
    });
  };

  const removeImage = (imageId) => {
    setFormData(prev => ({
      ...prev,
      images: prev.images.filter(img => img.id !== imageId),
    }));
  };

  const addSize = () => {
    setFormData(prev => ({
      ...prev,
      sizes: [...prev.sizes, ''],
    }));
  };

  const removeSize = (index) => {
    setFormData(prev => ({
      ...prev,
      sizes: prev.sizes.filter((_, i) => i !== index),
    }));
  };

  const handleSizeChange = (index, value) => {
    setFormData(prev => ({
      ...prev,
      sizes: prev.sizes.map((size, i) => (i === index ? value : size)),
    }));
  };

  const addColor = () => {
    const defaultColor = '#' + Math.floor(Math.random()*16777215).toString(16);
    setFormData(prev => ({
      ...prev,
      colors: [...prev.colors, defaultColor],
    }));
  };

  const removeColor = (index) => {
    setFormData(prev => ({
      ...prev,
      colors: prev.colors.filter((_, i) => i !== index),
    }));
  };

  const handleColorChange = (index, value) => {
    setFormData(prev => ({
      ...prev,
      colors: prev.colors.map((color, i) => (i === index ? value : color)),
    }));
  };

  const addTag = (e) => {
    if (e.key === 'Enter' && e.target.value.trim()) {
      const tag = e.target.value.trim();
      if (!formData.tags.includes(tag)) {
        setFormData(prev => ({
          ...prev,
          tags: [...prev.tags, tag],
        }));
        e.target.value = '';
      }
    }
  };

  const removeTag = (tagToRemove) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(tag => tag !== tagToRemove),
    }));
  };

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.name.trim()) {
      newErrors.name = 'Product name is required';
    }
    
    if (!formData.description.trim()) {
      newErrors.description = 'Description is required';
    }
    
    if (!formData.price || parseFloat(formData.price) <= 0) {
      newErrors.price = 'Price must be greater than 0';
    }
    
    if (formData.type === 'physical' && formData.stock < 0) {
      newErrors.stock = 'Stock must be at least 0';
    }
    
    if (formData.images.length === 0) {
      newErrors.images = 'At least one image is required';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }
    
    try {
      const formDataToSubmit = new FormData();
      
      // Add text fields
      formDataToSubmit.append('name', formData.name);
      formDataToSubmit.append('description', formData.description);
      formDataToSubmit.append('price', formData.price);
      formDataToSubmit.append('type', formData.type);
      
      // Add type-specific fields
      if (formData.type === 'digital') {
        formDataToSubmit.append('crypto', formData.crypto);
      } else {
        formDataToSubmit.append('stock', formData.stock);
        formDataToSubmit.append('sizes', JSON.stringify(formData.sizes));
        formDataToSubmit.append('colors', JSON.stringify(formData.colors));
      }
      
      // Add tags
      if (formData.tags.length > 0) {
        formDataToSubmit.append('tags', JSON.stringify(formData.tags));
      }
      
      // Add images
      formData.images.forEach(image => {
        formDataToSubmit.append('images', image.file);
      });
      
      const result = await createProductMutation.mutateAsync(formDataToSubmit);
      
    } catch (error) {
      console.error('Error creating product:', error);
    }
  };

  return (
    <Container maxWidth="md" sx={{ py: 3 }}>
      <Typography variant="h4" mb={3}>
        Create New Product
      </Typography>
      
      <Paper sx={{ p: 3, mb: 3 }}>
        <form onSubmit={handleSubmit}>
          {/* Product Type */}
          <FormControl component="fieldset" sx={{ mb: 3 }}>
            <FormLabel component="legend">Product Type</FormLabel>
            <RadioGroup
              row
              value={formData.type}
              onChange={handleTypeChange}
            >
              <FormControlLabel
                value="physical"
                control={<Radio />}
                label="Physical Product"
              />
              <FormControlLabel
                value="digital"
                control={<Radio />}
                label="Digital Product"
              />
            </RadioGroup>
          </FormControl>

          {/* Basic Info */}
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Product Name"
                value={formData.name}
                onChange={(e) => handleInputChange('name', e)}
                error={!!errors.name}
                helperText={errors.name}
                required
              />
            </Grid>
            
            <Grid item xs={12}>
              <TextField
                fullWidth
                multiline
                rows={4}
                label="Description"
                value={formData.description}
                onChange={(e) => handleInputChange('description', e)}
                error={!!errors.description}
                helperText={errors.description}
                required
              />
            </Grid>
            
            <Grid item xs={6}>
              <TextField
                fullWidth
                label="Price"
                type="number"
                value={formData.price}
                onChange={(e) => handleInputChange('price', e)}
                error={!!errors.price}
                helperText={errors.price}
                required
                InputProps={{
                  startAdornment: formData.type === 'physical' ? '$' : undefined,
                }}
              />
            </Grid>
            
            {formData.type === 'digital' && (
              <Grid item xs={6}>
                <FormControl fullWidth>
                  <InputLabel id="crypto-select-label">Cryptocurrency</InputLabel>
                  <Select
                    value={formData.crypto}
                    onChange={(e) => handleInputChange('crypto', e)}
                    label="Cryptocurrency"
                  >
                    <MenuItem value="ETH">Ethereum (ETH)</MenuItem>
                    <MenuItem value="BTC">Bitcoin (BTC)</MenuItem>
                    <MenuItem value="USDT">Tether (USDT)</MenuItem>
                    <MenuItem value="BNB">Binance Coin (BNB)</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
            )}
            
            {formData.type === 'physical' && (
              <Grid item xs={6}>
                <TextField
                  fullWidth
                  type="number"
                  label="Stock"
                  value={formData.stock}
                  onChange={(e) => handleInputChange('stock', e)}
                  error={!!errors.stock}
                  helperText={errors.stock}
                />
              </Grid>
            )}
          </Grid>

          {/* Images */}
          <Box sx={{ mb: 3 }}>
            <Typography variant="h6" mb={2}>
              Product Images
            </Typography>
            <Box
              sx={{
                border: '2px dashed',
                borderColor: 'divider',
                borderRadius: 2,
                p: 2,
                textAlign: 'center',
                cursor: 'pointer',
                transition: 'all 0.3s ease',
                '&:hover': {
                  borderColor: 'primary.main',
                  backgroundColor: alpha(theme.palette.primary.main, 0.04),
                },
              }}
              onClick={() => fileInputRef.current?.click()}
            >
              <CloudUpload sx={{ fontSize: 48, color: 'text.secondary' }} />
              <Typography variant="body2" color="text.secondary">
                Click to upload or drag and drop
              </Typography>
              <Typography variant="caption" color="text.secondary">
                PNG, JPG, GIF up to 5MB
              </Typography>
              <input
                type="file"
                ref={fileInputRef}
                multiple
                accept="image/*"
                onChange={handleImageUpload}
                style={{ display: 'none' }}
              />
            </Box>
            
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 2 }}>
              {formData.images.map((image, index) => (
                <Box
                  key={image.id}
                  sx={{
                    position: 'relative',
                    width: 100,
                    height: 100,
                    borderRadius: 1,
                    overflow: 'hidden',
                  }}
                >
                  <img
                    src={image.url}
                    alt={`Product image ${index + 1}`}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                    }}
                  />
                  <IconButton
                    size="small"
                    sx={{
                      position: 'absolute',
                      top: 4,
                      right: 4,
                      backgroundColor: 'rgba(0, 0, 0, 0.7)',
                      color: 'white',
                      '&:hover': {
                        backgroundColor: 'rgba(0, 0, 0, 0.9)',
                      },
                    }}
                    onClick={() => removeImage(image.id)}
                  >
                    <RemoveIcon fontSize="small" />
                  </IconButton>
                </Box>
              ))}
            </Box>
          </Box>

          {/* Physical Product Options */}
          {formData.type === 'physical' && (
            <>
              {/* Sizes */}
              <Box sx={{ mb: 3 }}>
                <Box
                  sx={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    mb: 2,
                  }}
                >
                  <Typography variant="h6">Sizes</Typography>
                  <Button
                    size="small"
                    startIcon={<AddIcon />}
                    onClick={addSize}
                  >
                    Add Size
                  </Button>
                </Box>
                
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                  {formData.sizes.map((size, index) => (
                    <TextField
                      key={index}
                      size="small"
                      value={size}
                      onChange={(e) => handleSizeChange(index, e.target.value)}
                      InputProps={{
                        sx: { width: '80px' },
                    />
                  ))}
                </Box>
              </Box>

              {/* Colors */}
              <Box sx={{ mb: 3 }}>
                <Box
                  sx={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    mb: 2,
                  }}
                >
                  <Typography variant="h6">Colors</Typography>
                  <Button
                    size="small"
                    startIcon={<AddIcon />}
                    onClick={addColor}
                  >
                    Add Color
                  </Button>
                </Box>
                
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                  {formData.colors.map((color, index) => (
                    <Box
                      key={index}
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 1,
                      }}
                    >
                      <input
                        type="color"
                        value={color}
                        onChange={(e) => handleColorChange(index, e.target.value)}
                        style={{
                          width: '40px',
                          height: '40px',
                          border: 'none',
                          borderRadius: '50%',
                          cursor: 'pointer',
                        }}
                      />
                      <IconButton
                        size="small"
                        onClick={() => removeColor(index)}
                      >
                        <RemoveIcon fontSize="small" />
                      </IconButton>
                    </Box>
                  ))}
                </Box>
              </Box>

              {/* Stock */}
              <Box sx={{ mb: 3 }}>
                <TextField
                  fullWidth
                  type="number"
                  label="Stock"
                  value={formData.stock}
                  onChange={(e) => handleInputChange('stock', e)}
                  error={!!errors.stock}
                  helperText={errors.stock}
                />
              </Box>
            </>
          )}

          {/* Tags */}
          <Box sx={{ mb: 3 }}>
            <TextField
              fullWidth
              label="Tags"
              placeholder="Add tags and press Enter"
              onKeyDown={addTag}
            />
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1 }}>
              {formData.tags.map((tag, index) => (
                <Chip
                  key={index}
                  label={tag}
                  onDelete={() => removeTag(tag)}
                  sx={{ m: 0.5 }}
                />
              ))}
            </Box>
          </Box>

          {/* Form Actions */}
          <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2, mt: 3 }}>
            <Button
              variant="outlined"
              onClick={() => navigate('/products')}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={createProductMutation.isLoading}
              onClick={handleSubmit}
            >
              {createProductMutation.isLoading ? 'Creating...' : 'Create Product'}
            </Button>
          </Box>
        </form>
      </Paper>
    </Container>
  );
};

export default CreateProduct;
