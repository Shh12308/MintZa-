import React, { useState } from 'react';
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
  Button,
  Select,
} from '@mui/material';
import {
  Search as SearchIcon,
  FilterList,
  Star,
  ShoppingCart,
  FavoriteBorder,
  Share,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useInfiniteQuery } from '@tanstack/react-query';

const Browse = () => {
  const navigate = useNavigate();

  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState('all');
  const [sortBy, setSortBy] = useState('popular');

  /* =====================
     Infinite Query (FIX)
  ===================== */

  const {
    data,
    isLoading,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery(
    ['products', filter, sortBy, searchTerm],
    async ({ pageParam = 1 }) => {
      const params = new URLSearchParams({
        page: pageParam,
        limit: 20,
        ...(filter !== 'all' && { type: filter }),
        ...(sortBy !== 'popular' && { sort: sortBy }),
        ...(searchTerm && { search: searchTerm }),
      });

      const res = await fetch(`/api/products?${params}`);
      if (!res.ok) throw new Error('Failed to fetch products');

      return res.json();
    },
    {
      getNextPageParam: (lastPage) =>
        lastPage?.hasNextPage ? lastPage.page + 1 : undefined,
    }
  );

  /* =====================
     SAFE ARRAY GUARANTEE
  ===================== */

  const products = Array.isArray(data?.pages)
    ? data.pages.flatMap((p) => Array.isArray(p.items) ? p.items : [])
    : [];

  /* =====================
     Loading / Error
  ===================== */

  if (isLoading) {
    return (
      <Container sx={{ py: 3 }}>
        <Grid container spacing={3}>
          {Array.from({ length: 8 }).map((_, i) => (
            <Grid item xs={12} sm={6} md={4} lg={3} key={i}>
              <Card>
                <Skeleton variant="rectangular" height={200} />
                <CardContent>
                  <Skeleton width="80%" />
                  <Skeleton width="60%" />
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
      <Container sx={{ py: 3 }}>
        <Typography color="error" align="center">
          Failed to load products
        </Typography>
      </Container>
    );
  }

  /* =====================
     Render
  ===================== */

  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      {/* Search / Filters */}
      <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexGrow: 1 }}>
          <SearchIcon />
          <input
            placeholder="Search products..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ width: '100%', padding: 8 }}
          />
        </Box>

        <FilterList />

        {['all', 'physical', 'digital'].map((t) => (
          <Button
            key={t}
            variant={filter === t ? 'contained' : 'outlined'}
            onClick={() => setFilter(t)}
          >
            {t}
          </Button>
        ))}

        <Select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          size="small"
        >
          <option value="popular">Popular</option>
          <option value="price-low">Price: Low → High</option>
          <option value="price-high">Price: High → Low</option>
          <option value="newest">Newest</option>
          <option value="rating">Rating</option>
        </Select>
      </Box>

      <Typography variant="h6" mb={2}>
        {products.length} Products
      </Typography>

      {/* Products Grid */}
      <Grid container spacing={3}>
        {products.map((product) => (
          <Grid item xs={12} sm={6} md={4} lg={3} key={product.id}>
            <Card
              sx={{ height: '100%', cursor: 'pointer' }}
              onClick={() => navigate(`/product/${product.id}`)}
            >
              <CardMedia
                component="img"
                height={200}
                image={product.images?.[0] || 'https://picsum.photos/300/200'}
                alt={product.name}
              />

              <CardContent>
                <Typography fontWeight={600} noWrap>
                  {product.name}
                </Typography>

                <Typography variant="body2" color="text.secondary" noWrap>
                  {product.description}
                </Typography>

                <Typography color="primary" fontWeight="bold" mt={1}>
                  {product.type === 'physical'
                    ? `$${product.price}`
                    : `${product.price} ${product.crypto}`}
                </Typography>

                <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 1 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <Star fontSize="small" color="warning" />
                    <Typography variant="body2">
                      {product.rating ?? 4.5}
                    </Typography>
                  </Box>

                  <Chip
                    size="small"
                    label={product.type}
                    color={product.type === 'physical' ? 'success' : 'warning'}
                  />
                </Box>

                <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 1 }}>
                  <IconButton size="small"><FavoriteBorder /></IconButton>
                  <IconButton size="small"><Share /></IconButton>
                  <IconButton size="small"><ShoppingCart /></IconButton>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {hasNextPage && (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
          <Button
            onClick={fetchNextPage}
            disabled={isFetchingNextPage}
            variant="contained"
          >
            {isFetchingNextPage ? 'Loading...' : 'Load More'}
          </Button>
        </Box>
      )}
    </Container>
  );
};

export default Browse;
