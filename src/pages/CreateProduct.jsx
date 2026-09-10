import React, { useState } from 'react';
import {
  Box,
  Container,
  Typography,
  TextField,
  Button,
  FormControl,
  RadioGroup,
  FormControlLabel,
  Radio,
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { createProduct } from '../utils/api';

const CreateProduct = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    type: 'physical',
    sizes: ['M'],
    colors: ['#000000'],
    stock: 0,
    tags: [],
    images: [],
  });

  const [loading, setLoading] = useState(false);

  // --------------------------------------------------
  // Handle text/number inputs
  // --------------------------------------------------
  const handleInputChange = (field) => (e) => {
    setFormData((prev) => ({
      ...prev,
      [field]: e.target.value,
    }));
  };

  // --------------------------------------------------
  // Handle product type
  // --------------------------------------------------
  const handleTypeChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      type: e.target.value,
    }));
  };

  // --------------------------------------------------
  // Submit product
  // --------------------------------------------------
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      alert('Please enter a product name.');
      return;
    }

    if (!formData.price || Number(formData.price) <= 0) {
      alert('Please enter a valid price.');
      return;
    }

    if (!formData.description.trim()) {
      alert('Please enter a description.');
      return;
    }

    if (
      formData.type === 'physical' &&
      Number(formData.stock) < 0
    ) {
      alert('Stock cannot be negative.');
      return;
    }

    setLoading(true);

    try {
      const data = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        price: Number(formData.price),
        type: formData.type,
        stock:
          formData.type === 'physical'
            ? Number(formData.stock || 0)
            : 0,
        tags: formData.tags,
        sizes:
          formData.type === 'physical'
            ? formData.sizes
            : [],
        colors:
          formData.type === 'physical'
            ? formData.colors
            : [],
        images: [],
      };

      await createProduct(data);

      alert('Product created successfully!');

      // Go back to browse page
      navigate('/');
    } catch (err) {
      console.error('Create product error:', err);

      alert(
        err?.message ||
        'Failed to create product. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container
      maxWidth="md"
      sx={{
        py: 4,
      }}
    >
      {/* PAGE TITLE */}
      <Typography
        variant="h4"
        sx={{
          mb: 3,
          fontWeight: 'bold',
        }}
      >
        Sell Your Product
      </Typography>

      {/* FORM */}
      <Box
        component="form"
        onSubmit={handleSubmit}
        sx={{
          bgcolor: '#1e1e1e',
          p: 3,
          borderRadius: 2,
        }}
      >
        {/* PRODUCT TYPE */}
        <FormControl
          component="fieldset"
          sx={{
            mb: 3,
          }}
        >
          <Typography
            variant="subtitle1"
            sx={{
              mb: 1,
              color: 'white',
            }}
          >
            Product Type
          </Typography>

          <RadioGroup
            row
            value={formData.type}
            onChange={handleTypeChange}
          >
            <FormControlLabel
              value="physical"
              control={<Radio />}
              label="Physical"
            />

            <FormControlLabel
              value="digital"
              control={<Radio />}
              label="Digital"
            />
          </RadioGroup>
        </FormControl>

        {/* NAME */}
        <TextField
          fullWidth
          label="Product Name"
          required
          value={formData.name}
          onChange={handleInputChange('name')}
          sx={{
            mb: 2,
          }}
        />

        {/* PRICE */}
        <TextField
          fullWidth
          label="Price"
          type="number"
          required
          value={formData.price}
          onChange={handleInputChange('price')}
          inputProps={{
            min: 0,
            step: '0.01',
          }}
          sx={{
            mb: 2,
          }}
        />

        {/* DESCRIPTION */}
        <TextField
          fullWidth
          label="Description"
          multiline
          rows={4}
          required
          value={formData.description}
          onChange={handleInputChange('description')}
          sx={{
            mb: 2,
          }}
        />

        {/* PHYSICAL PRODUCT FIELDS */}
        {formData.type === 'physical' && (
          <>
            {/* STOCK */}
            <TextField
              fullWidth
              label="Stock"
              type="number"
              value={formData.stock}
              onChange={handleInputChange('stock')}
              inputProps={{
                min: 0,
              }}
              sx={{
                mb: 2,
              }}
            />

            {/* INFO */}
            <Box
              sx={{
                mb: 3,
                p: 2,
                borderRadius: 1,
                bgcolor: '#292929',
              }}
            >
              <Typography
                variant="body2"
                sx={{
                  color: '#aaa',
                }}
              >
                Default size: M
              </Typography>

              <Typography
                variant="body2"
                sx={{
                  color: '#aaa',
                  mt: 0.5,
                }}
              >
                Default color: Black
              </Typography>
            </Box>
          </>
        )}

        {/* DIGITAL PRODUCT INFO */}
        {formData.type === 'digital' && (
          <Box
            sx={{
              mb: 3,
              p: 2,
              borderRadius: 1,
              bgcolor: '#292929',
            }}
          >
            <Typography
              variant="body2"
              sx={{
                color: '#aaa',
              }}
            >
              This product will be listed as a digital product.
            </Typography>
          </Box>
        )}

        {/* SUBMIT */}
        <Button
          type="submit"
          variant="contained"
          disabled={loading}
          fullWidth
          size="large"
        >
          {loading ? 'Creating...' : 'List Product'}
        </Button>
      </Box>
    </Container>
  );
};

export default CreateProduct;
