import React, { useState, useEffect } from 'react';
import { Box, Container, Typography, Grid, Card, CardMedia, CardContent, Button, Chip, TextField, MenuItem } from '@mui/material';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import { getProducts } from '../utils/api';

const BrowsePage = ({ addToCart }) => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');

  useEffect(() => {
    loadProducts();
  }, [filter, search]);

  const loadProducts = async () => {
    try {
      setLoading(true);
      const params = {};
      if (filter !== 'All') params.type = filter.toLowerCase();
      if (search) params.search = search;

      const res = await getProducts(params);
      setProducts(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <Box sx={{p:4, textAlign:'center'}}>Loading...</Box>;

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Typography variant="h4" gutterBottom>S shop</Typography>

      {/* Filters */}
      <Box sx={{ display: 'flex', gap: 2, mb: 4, flexWrap: 'wrap' }}>
        <TextField 
          label="Search" 
          value={search} 
          onChange={(e) => setSearch(e.target.value)}
          size="small"
        />
        <TextField
          select
          label="Type"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          sx={{ width: 150 }}
          size="small"
        >
          {['All', 'Physical', 'Digital'].map((option) => (
            <MenuItem key={option} value={option}>{option}</MenuItem>
          ))}
        </TextField>
      </Box>

      {/* Grid */}
      <Grid container spacing={3}>
        {products.map((p) => (
          <Grid item xs={12} sm={6} md={4} key={p.id}>
            <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column', bgcolor: '#1e1e1e' }}>
              <CardMedia
                component="img"
                height="200"
                image={p.images && p.images.length > 0 ? p.images[0] : 'https://via.placeholder.com/300'}
                alt={p.name}
              />
              <CardContent sx={{ flexGrow: 1 }}>
                <Typography gutterBottom variant="h6" component="div">
                  {p.name}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  Seller: {p.creator_name}
                </Typography>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Typography variant="h6" color="primary">
                    ${p.price}
                  </Typography>
                  <Chip label={p.type} size="small" variant="outlined" />
                </Box>
              </CardContent>
              <Box sx={{ p: 2 }}>
                <Button 
                  fullWidth 
                  variant="contained" 
                  startIcon={<ShoppingCartIcon />}
                  onClick={() => addToCart(p)}
                >
                  Add to Cart
                </Button>
              </Box>
            </Card>
          </Grid>
        ))}
      </Grid>
    </Container>
  );
};

export default BrowsePage;
