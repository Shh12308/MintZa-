// src/pages/Browse.jsx
import React, { useState, useEffect } from 'react';
import {
  Box,
  Container,
  Typography,
  Grid,
  Card,
  CardMedia,
  CardContent,
  Chip,
  IconButton,
  Skeleton,
  useTheme,
  alpha,
} from '@mui/material';
import {
  Search as SearchIcon,
  FilterList,
  TrendingUp,
  Star,
  Visibility,
  ShoppingCart,
  FavoriteBorder,
  Share,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { productAPI } from '../services/api';

const Browse = () => {
  const theme = useTheme();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState('all');
  const [sortBy, setSortBy] = useState('popular');
  const [page, setPage] = useState(1);
  
  // Fetch products
  const {
    data: products,
    isLoading,
    error,
    fetchNextPage,
    hasNextPage,
  isFetchingNextPage
  } = useQuery({
    queryKey: ['products', page, filter, sortBy, searchTerm],
    queryFn: ({ queryKey: [page, filter, sortBy, searchTerm] }) => {
      const params = new URLSearchParams({
        page: queryKey[1],
        limit: 20,
        ...(filter !== 'all' && { type: filter },
        ...(sortBy !== 'popular' && { sort: sortBy }),
        ...(searchTerm && { search: searchTerm }
      });
      
      return fetch(`/api/products?${params}`);
    },
    getNextPageParam: (lastPage, allPages) => {
      if (!lastPage || !allPages.length) return undefined;
      const urlParams = new URLSearchParams(lastPage);
      const page = parseInt(urlParams.get('page') || '1';
      return fetch(`/api/products?page=${page}&limit=20`);
    },
  });

  const handleSearch = (event) => {
    if (event.key === 'Enter') {
      setSearchTerm(event.target.value);
    }
  };

  const handleFilterChange = (event) => {
    setFilter(event.target.value);
    setPage(1);
  };

  const handleSortChange = (event) => {
    setSortBy(event.target.value);
    setPage(1);
  };

  const handleProductClick = (productId) => {
    navigate(`/product/${productId}`);
  };

  const handleAddToCart = (product) => {
    // Add to cart logic here
    console.log('Add to cart:', product);
  };

  const handleLike = (product) => {
    // Like logic here
    console.log('Like:', product);
  };

  const handleShare = (product) => {
    // Share logic here
    console.log('Share:', product);
  };

  const loadMore = () => {
    if (hasNextPage) {
      fetchNextPage();
    }
  };

  if (isLoading) {
    return (
      <Container maxWidth="lg" sx={{ py: 3 }}>
          <Grid container spacing={3}>
            {[...Array(8)].map((_, index) => (
              <Grid item xs={12} sm={6} md={4} lg={3} key={index}>
                <Card>
                  <Skeleton variant="rectangular" height={200} />
                  <CardContent>
                    <Skeleton variant="text" width="80%" />
                    <Skeleton variant="text" width="60%" />
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
      </Container>
    );
  }

  if (error) {
    return (
      <Container maxWidth="sm" sx={{ py: 3 }}>
          <Typography variant="h5" color="error" align="center">
            Error loading products
          </Typography>
        </Container>
    );
  }

  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      {/* Search Bar */}
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          mb: 3,
          flexDirection: { xs: 'column', sm: 'row' },
          gap: 2,
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 2,
            flexGrow: 1,
            maxWidth: 500,
          }}
        >
          <SearchIcon sx={{ color: 'text.secondary' }} />
          <input
            type="text"
            placeholder="Search products..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyDown={handleSearch}
            style={{
              background: 'rgba(255, 255, 255, 0.1)',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              color: 'rgba(255, 255, 255, 0.8)',
              outline: 'none',
              width: '100%',
            }}
          />
        </Box>
        
        <Box sx={{ display: { xs: 'none', sm: 'flex' }}>
          <FilterList sx={{ display: 'flex', gap: 1 }}>
            {['all', 'physical', 'digital'].map((filterType) => (
              <Button
                key={filterType}
                variant={filter === filter ? 'contained' : 'outlined'}
                size="small"
                onClick={handleFilterChange}
                value={filterType}
                sx={{
                  textTransform: 'capitalize',
                }}
              >
                {filterType}
              </Button>
            ))}
          </FilterList>
          
          <Select
            value={sortBy}
            onChange={handleSortChange}
            size="small"
            sx={{
              minWidth: 120,
            backgroundColor: 'rgba(255, 255, 255, 0.1)',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              color: 'rgba(255, 255, 255, 0.8)',
            }}
          >
            <option value="popular">Popular</option>
            <option value="price-low">Price: Low to High</option>
            <option value="price-high">Price: High to Low</option>
            <option value="newest">Newest First</option>
            <option value="rating">Best Rating</option>
          </Select>
        </Box>
      </Box>

      {/* Product Count */}
      <Box
        sx={{
          display: { xs: 'flex', sm: 'none', lg: 'flex' },
          justifyContent: 'space-between',
          alignItems: 'center',
          mb: 3,
        }}
      >
        <Typography variant="h6">
          {filteredProducts.length} Products
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {filter === 'all' ? 'All Products' : `${filter} Products`}
        </Typography>
      </Box>

      {/* Products Grid */}
      <Grid container spacing={3}>
        {filteredProducts.map((product) => (
          <Grid item xs={12} sm={6} md={4} lg={3} key={product.id}>
            <Card
              sx={{
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                cursor: 'pointer',
                transition: 'all 0.3s ease',
                '&:hover': {
                  transform: 'translateY(-4px)',
                  boxShadow: theme.shadows[4],
                },
              }}
              onClick={() => handleProductClick(product.id)}
            >
              <CardMedia
                component="img"
                height={200}
                image={product.images?.[0] || 'https://picsum.photos/seed/product/300/200.jpg'}
                alt={product.name}
              />
              <CardContent sx={{ flexGrow: 1, p: 2 }}>
                <Typography
                  variant="h6"
                  component="h3"
                  sx={{
                    fontSize: '1rem',
                    fontWeight: 600,
                    mb: 1,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                  }}
                >
                  {product.name}
                </Typography>
                
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{
                    fontSize: '0.875rem',
                    mb: 1,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                  }}
                >
                  {product.description}
                </Typography>
                
                <Box
                  sx={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    mb: 1,
                  }}
                >
                  <Typography
                    variant="h6"
                    color="primary"
                    sx={{ fontWeight: 'bold' }}
                  >
                    {product.type === 'physical' ? `$${product.price}` : `${product.price} ${product.crypto}`}
                  </Typography>
                  {product.original_price && (
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      sx={{ textDecoration: 'div' }}
                    >
                      {product.type === 'physical' ? `$${product.original_price}` : `${product.original_price} ${product.crypto}`}
                    </Typography>
                  )}
                </Box>
                
                <Box
                  sx={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    mb: 1,
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <Star sx={{ fontSize: 16, color: 'warning.main' }} />
                    <Typography variant="body2" sx={{ ml: 0.5 }}>
                      {product.rating || 4.5}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      ({product.sold || 0})
                    </Typography>
                  </Box>
                  
                  <Chip
                    size="small"
                    label={product.type === 'physical' ? 'Physical' : 'Digital'}
                    color={product.type === 'physical' ? 'success' : 'warning'}
                  />
                </Box>
                
                <Box
                  sx={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <IconButton
                    size="small"
                    onClick={() => handleLike(product)}
                  >
                    <FavoriteBorder />
                  </IconButton>
                  <IconButton
                    size="small"
                    onClick={() => handleShare(product)}
                  >
                    <Share />
                  </IconButton>
                  <IconButton
                    size="small"
                    onClick={() => handleAddToCart(product)}
                  >
                    <ShoppingCart />
                  </IconButton>
                </Box>
              </CardContent>
            </Card>
          </Grid>
          
          {/* Load More Button */}
          {hasNextPage && (
            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3 }}>
              <Button
                onClick={loadMore}
                variant="contained"
                disabled={isFetchingNextPage}
              >
                {isFetchingNextPage ? 'Loading...' : 'Load More'}
              </Button>
            </Box>
          )}
        </Grid>
    </Container>
  );
};

export default Browse;
