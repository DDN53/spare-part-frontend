import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import itemService from '../services/itemService';
import categoryService from '../services/categoryService';
import cartService from '../services/cartService';
import ItemCard from '../components/itemCard';
import Toast from '../components/Toast';
import '../styles/Items.css';

const Items = () => {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    category: '',
    minPrice: '',
    maxPrice: '',
    sortBy: 'name'
  });
  const [searchParams, setSearchParams] = useSearchParams();
  const [toast, setToast] = useState({ open: false, message: '', type: 'success' });
  const navTimeoutRef = useRef(null);

  useEffect(() => {
    loadCategories();
    
    // Get category from URL params
    const categoryParam = searchParams.get('category');
    if (categoryParam) {
      setFilters(prev => ({ ...prev, category: categoryParam }));
    }
  }, [searchParams]);

  useEffect(() => {
    loadItems();
  }, [filters]);

  const loadCategories = async () => {
    try {
      const result = await categoryService.getCategories();
      if (result.success) {
        setCategories(Array.isArray(result.data) ? result.data : []);
      }
    } catch (error) {
      setToast({ open: true, message: 'Error loading categories', type: 'error' });
    }
  };

  const formatItem = (item) => {
    const price = item.price ?? 0;
    const originalPrice = item.originalPrice ?? item.oldPrice ?? null;
    const discount =
      originalPrice && originalPrice > price
        ? Math.round(((originalPrice - price) / originalPrice) * 100)
        : 0;

    return {
      ...item,
      price,
      originalPrice,
      discount,
      shortDescription: item.shortDescription || item.description || '',
      averageRating: item.averageRating ?? 0,
      reviewCount: item.reviewCount ?? 0,
    };
  };

  const loadItems = async () => {
    setLoading(true);
    try {
      const params = Object.fromEntries(
        Object.entries(filters).filter(([, value]) => value !== '' && value != null)
      );
      const result = await itemService.getItems(params);
      if (result.success) {
        const items = Array.isArray(result.data) ? result.data : [];
        setItems(items.map(formatItem));
      }
    } catch (error) {
      setToast({ open: true, message: 'Error loading items', type: 'error' });
    }
    setLoading(false);
  };

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({
      ...prev,
      [name]: value
    }));

    if (name === 'category') {
      const next = new URLSearchParams(searchParams);
      if (value) next.set('category', value);
      else next.delete('category');
      setSearchParams(next);
    }
  };

  const handleAddToCart = async (itemId) => {
    try {
      const result = await cartService.addToCart(itemId, 1);
      if (result.success) {
        // Dispatch cart updated event
        window.dispatchEvent(new Event('cart-updated'));
        setToast({ open: true, message: 'Item added to cart successfully!', type: 'success' });
      } else {
        setToast({ open: true, message: result.message || 'Error adding item to cart', type: 'error' });
      }
    } catch (error) {
      setToast({ open: true, message: 'Please login to add items to cart', type: 'error' });
    }
  };

  return (
    <div className="items-page">
      <div className="container">
        <div className="page-header">
          <h1>All Services</h1>
          <p>Browse our collection of premium subscriptions and services</p>
        </div>

        <div className="items-content">
          {/* Filters Sidebar */}
          <div className="filters-sidebar">
            <div className="filter-section">
              <h3>Categories</h3>
              <select 
                name="category" 
                value={filters.category} 
                onChange={handleFilterChange}
                className="form-control"
              >
                <option value="">All Categories</option>
                {categories.map(category => (
                  <option key={category._id} value={category._id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="filter-section">
              <h3>Price Range</h3>
              <div className="price-inputs">
                <input
                  type="number"
                  name="minPrice"
                  placeholder="Min"
                  value={filters.minPrice}
                  onChange={handleFilterChange}
                  className="form-control"
                />
                <input
                  type="number"
                  name="maxPrice"
                  placeholder="Max"
                  value={filters.maxPrice}
                  onChange={handleFilterChange}
                  className="form-control"
                />
              </div>
            </div>

            <div className="filter-section">
              <h3>Sort By</h3>
              <select 
                name="sortBy" 
                value={filters.sortBy} 
                onChange={handleFilterChange}
                className="form-control"
              >
                <option value="name">Name</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
                <option value="rating">Rating</option>
                <option value="newest">Newest</option>
              </select>
            </div>
          </div>

          {/* Items Grid */}
          <div className="items-main">
            {loading ? (
              <>
                <div className="items-header">
                  <div className="skeleton sk-items-header" />
                </div>

                <div className="items-grid">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <ItemCard key={`sk-${i}`} loading={true} />
                  ))}
                </div>
              </>
            ) : (
              <>
                <div className="items-header">
                  <p>{items.length} services found</p>
                </div>

                <div className="items-grid">
                  {items.map(item => (
                    <ItemCard
                      key={item._id}
                      item={item}
                      onAddToCart={handleAddToCart}
                      showActions={true}
                    />
                  ))}
                </div>

                {items.length === 0 && (
                  <div className="no-items">
                    <h3>No services found</h3>
                    <p>Try adjusting your filters or search criteria.</p>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      <Toast
        open={toast.open}
        message={toast.message}
        type={toast.type}
        onClose={() => setToast((t) => ({ ...t, open: false }))}
      />
    </div>
  );
};

export default Items;