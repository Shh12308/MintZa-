import React, { useState, useRef } from 'react';
import {
  Box, Container, Typography, TextField, Button, 
  FormControl, RadioGroup, FormControlLabel, Radio, 
  InputLabel, Select, MenuItem, OutlinedInput, Chip, IconButton 
} from '@mui/material';
import { Add as AddIcon, Remove as RemoveIcon } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { createProduct } from '../utils/api';

const CreateProduct = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  
  const [formData, setFormData] = useState({
    name: '', description: '', price: '', type: 'physical',
    sizes: ['M'], colors: ['#000000'], stock: 0, tags: [], images: []
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      // Note: In a real app with S3, you upload files first to get URLs, 
      // then send URLs. For this backend example, we send FormData directly.
      const data = new FormData();
      data.append('name', formData.name);
      data.append('description', formData.description);
      data.append('price', formData.price);
      data.append('type', formData.type);
      data.append('stock', formData.stock);
      data.append('tags', JSON.stringify(formData.tags));
      data.append('sizes', JSON.stringify(formData.sizes));
      data.append('colors', JSON.stringify(formData.colors));
      
      // Append images (if using the backend upload middleware)
      formData.images.forEach(img => {
        // Assuming img is a File object from state. 
        // If you are storing base64 strings, handle accordingly.
        if (img.file) data.append('images', img.file);
      });

      await createProduct(data);
      navigate('/'); // Go back to browse
    } catch (err) {
      console.error(err);
      alert("Failed to create product");
    } finally {
      setLoading(false);
    }
  };

  // Simplified Handlers for brevity (refer to original logic for full implementation)
  const handleInputChange = (field) => (e) => setFormData({ ...formData, [field]: e.target.value });

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Typography variant="h4" mb={3}>Sell Your Product</Typography>
      
      <Box component="form" onSubmit={handleSubmit} sx={{ bgcolor: '#1e1e1e', p: 3, borderRadius: 2 }}>
        <FormControl component="fieldset" sx={{ mb: 3 }}>
          <RadioGroup row value={formData.type} onChange={(e) => setFormData({...formData, type: e.target.value})}>
            <FormControlLabel value="physical" control={<Radio />} label="Physical" />
            <FormControlLabel value="digital" control={<Radio />} label="Digital" />
          </RadioGroup>
        </FormControl>

        <TextField fullWidth label="Name" required sx={{ mb: 2 }} onChange={handleInputChange('name')} />
        <TextField fullWidth label="Price" type="number" required sx={{ mb: 2 }} onChange={handleInputChange('price')} />
        <TextField fullWidth label="Description" multiline rows={3} required sx={{ mb: 2 }} onChange={handleInputChange('description')} />
        
        {formData.type === 'physical' && (
           <TextField fullWidth label="Stock" type="number" sx={{ mb: 2 }} onChange={handleInputChange('stock')} />
        )}

        <Button type="submit" variant="contained" disabled={loading} fullWidth>
          {loading ? 'Creating...' : 'List Product'}
        </Button>
      </Box>
    </Container>
  );
};

export default CreateProduct;
