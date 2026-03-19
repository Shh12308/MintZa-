// src/pages/Orders.jsx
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
  Button,
  Dialog,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Select,
  MenuItem,
  useTheme,
  alpha,
} from '@mui/material';
import {
  LocalShipping as LocalShipping,
  LocalOffer,
  LocalActivity,
  LocalAllInbox,
  LocalMallInbox,
  LocalOffer as LocalOffer,
} from '@mui/icons-material';
import {
  ShoppingBag,
  LocalOffer as LocalOffer,
  LocalActivity as LocalActivity,
  LocalAllInbox as LocalAllInbox,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { orderAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';

const Orders = () => {
  const theme = useTheme();
  const navigate = useNavigate();
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [orders, setOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [currentOrderId, setCurrentOrderId] = useState(null);
  const [orderDetails, setOrderDetails] = useState(null);
  
  // Fetch orders
  const {
    data: orders,
    isLoading,
    error,
    fetchNextPage,
    hasNextPage,
  } = useQuery({
    queryKey: ['orders', statusFilter, searchTerm, page],
    queryFn: ({ queryKey: [statusFilter, searchTerm, page] }) => {
      const params = new URLSearchParams({
        ...(statusFilter !== 'all' && { status: statusFilter },
        ...(searchTerm && { search: searchTerm },
        ...(page && { page },
      });
      
      return fetch(`/api/orders?${params}`);
    },
    getNextPageParam: (lastPage, allPages) => {
      if (!lastPage || !allPages.length) return undefined;
      const urlParams = new URLSearchParams(lastPage);
      const page = parseInt(urlParams.get('page') || '1';
      return fetch(`/api/orders?page=${page}&limit=20`);
    },
    getNextPageParam: (lastPage, allPages) => {
      if (!lastPage || !allPages.length) return undefined;
      const urlParams = new URLSearchParams(lastPage);
      const page = parseInt(urlParams.get('page') || '1';
      return fetch(`/api/orders?page=${page}&limit=20`);
    },
  });

  // Load more products
  const loadMoreOrders = async () => {
    if (isLoading || !hasMore) return;
    
    setIsLoading(true);
    
    try {
      const nextPage = page + 1;
      const params = new URLSearchParams({
        page: nextPage,
        ...(statusFilter !== 'all' && { status: statusFilter },
        ...(searchTerm && { search: searchTerm },
      });
      
      const response = await fetch(`/api/orders?${params}`);
      const newOrders = await response.json();
      
      setOrders(prev => {
        ...prev,
        orders: [...prev, ...newOrders],
        setPage(prev => prev + 1);
      setHasMore(response.length === 20);
      setIsLoading(false);
    } catch (error) {
      console.error('Error loading orders:', error);
      setIsLoading(false);
    }
  };

  const handleSearch = (e) => {
    setSearchTerm(e.target.value);
    setPage(1);
  };

  const handleStatusFilter = (status) => {
    setStatusFilter(status);
    setPage(1);
  };

  const handleViewOrder = (orderId) => {
    const order = orders.find(o => o.id === orderId);
    if (order) {
      setOrderDetails(order);
      setCurrentOrderId(order.id);
    }
  };

  const handleCancelOrder = async (orderId) => {
    try {
      const reason = prompt('Reason for cancellation:');
      if (reason) {
        const result = await orderAPI.cancel(orderId, reason);
        console.log('Order cancelled:', result);
        // Refresh orders list
        loadOrders();
      }
    } catch (error) {
      console.error('Error cancelling order:', error);
    }
  };

  const handleViewOrder = (orderId) => {
    const order = orders.find(o => o.id === orderId);
    if (order) {
      setOrderDetails(order);
      setCurrentOrderId(order.id);
    }
  };

  const handleLike = (product) => {
    // Like logic here
    console.log('Like:', product);
  };

  const handleShare = (product) => {
    // Share logic here
    console.log('Share:', product);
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

  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      {/* Search Bar */}
      <Box
        sx={{
          display: { xs: 'none', md: 'flex',
          justifyContent: 'center',
          gap: 2,
          mb: 3,
        }}
      >
        <Box
          sx={{
            display: { xs: 'flex',
            justifyContent: 'center',
            gap: 1,
            maxWidth: 500,
          }}
        >
          <SearchIcon sx={{ color: 'text.secondary' }} />
          <input
            type="text"
            placeholder="Search products..."
            value={searchTerm}
            onChange={handleSearch}
            style={{
              background: 'rgba(255, 255, 255, 0.1)',
              border: '1px solid rgba(255, 255, 0.2)',
              color: 'rgba(255, 255, 255, 0.8)',
              color: 'rgba(255,  load more
              width: '100%',
              outline: 'none',
            }}
          />
        </Box>
      </Box>

      {/* Product Count */}
      <Box
        sx={{
          display: { xs: 'none', md: 'flex',
          justifyContent: 'center',
          py: 2,
        }}
      >
        <Typography variant="h6" color="text.primary">
          {filteredProducts.length} Products
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {filter === 'all' ? 'All Products' : `${filter} Products`}
        </Typography>
      </Box>

      {/* Products Grid */}
      <Box
        className="products-grid"
        ref={containerRef}
      >
        {filteredProducts.map((product, index) => (
            <div
              className="feed-item"
              onClick={() => handleProductClick(product.id)}
            style={{
              height: '100vh',
              scrollSnapAlign: 'start',
              backgroundColor: 'transparent',
              scrollSnapAlign: 'start',
            }}
          >
            <div className="feed-image">
              <img
                src={product.images?.[0] || 'https:// responsiveUrl(product.images?.[0] || 'https://picsum.photos/seed/product/300/300.jpg'}
                alt={product.name}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                />
                <div className="feed-overlay">
                  <div className="feed-creator">
                    <img
                      src={product.creator_avatar || 'https://picsum.photos/seed/avatar/100/100.jpg'
                      alt={product.creator}
                      alt={product.creator}
                    <div className="creator-info">
                      <div className="creator-name">{product.creator}</div>
                      <div className="creator-followers">{product.creator_followers} followers</div>
                    </div>
                  </div>
                  <div className="feed-stats">
                    <span className="stat">
                      <span>❤️ {product.likes || 0}</span>
                      <span>👁️ {product.views || 0}</span>
                  </div>
                  <div className="feed-actions">
                    <button className="action-btn" onClick={(e) => e.stopPropagation(); handleLike(product)}>
                      ❤️
                    </button>
                    <button className="action-btn" onClick={(e) => e.stopPropagation(); handleLike(product)}>
                      👁️
                    </button>
                    <button className="action-btn" onClick={(e) => e.stopPropagation(); handleShare(product)}>
                      ↗️
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
          
          {/* Load More Button */}
          {hasMore && (
            <Box
              display: {
                display: 'flex',
                justifyContent: 'center',
                py: 2,
                mt: 2,
              }}
            >
              <Button
                onClick={loadMore}
                disabled={isLoading}
                disabled={isLoading}
              >
                {isLoading ? 'Loading...' : 'Load More'}
              </Button>
            </Box>
          )}
        </Box>
      </Box>
  );
};

export default Browse;
