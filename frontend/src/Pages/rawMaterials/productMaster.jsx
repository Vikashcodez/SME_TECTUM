import React, { useState, useEffect, useContext, useCallback, useMemo } from 'react';
import { 
  Plus, 
  Search, 
  Edit, 
  Trash2, 
  X, 
  AlertCircle,
  Package,
  Layers,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Grid3x3,
  Table2,
  Upload,
  Image as ImageIcon,
  Eye,
  Building2,
  Clock,
  Hash,
  Tag,
  FileText,
  Save,
  ChevronLeft,
  ChevronRight,
  Maximize,
  Minimize,
  Loader
} from 'lucide-react';
import { AuthContext } from '../../context/AuthContext';

const API_BASE_URL = 'http://localhost:5000/api';
const IMAGE_BASE_URL = 'http://localhost:5000';

// Helper function to get full image URL
const getImageUrl = (imagePath) => {
  if (!imagePath) return null;
  if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
    return imagePath;
  }
  if (imagePath.startsWith('/uploads')) {
    return `${IMAGE_BASE_URL}${imagePath}`;
  }
  return `${IMAGE_BASE_URL}/uploads/products/${imagePath}`;
};

// API Service
const api = {
  getAll: async (params = {}) => {
    const queryParams = new URLSearchParams(params).toString();
    const response = await fetch(`${API_BASE_URL}/products?${queryParams}`);
    return response.json();
  },
  getById: async (id) => {
    const response = await fetch(`${API_BASE_URL}/products/${id}`);
    return response.json();
  },
  create: async (formData) => {
    const response = await fetch(`${API_BASE_URL}/products`, {
      method: 'POST',
      body: formData,
    });
    return response.json();
  },
  update: async (id, formData) => {
    const response = await fetch(`${API_BASE_URL}/products/${id}`, {
      method: 'PUT',
      body: formData,
    });
    return response.json();
  },
  delete: async (id) => {
    const response = await fetch(`${API_BASE_URL}/products/${id}`, {
      method: 'DELETE',
    });
    return response.json();
  },
  deleteImage: async (id, imageIndex) => {
    const response = await fetch(`${API_BASE_URL}/products/${id}/image`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageIndex }),
    });
    return response.json();
  },
  bulkDelete: async (ids) => {
    const response = await fetch(`${API_BASE_URL}/products/bulk/delete`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids }),
    });
    return response.json();
  }
};

// Loading Spinner
const LoadingSpinner = () => (
  <div className="flex justify-center items-center py-20">
    <div className="relative">
      <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-emerald-500"></div>
      <div className="animate-pulse absolute inset-0 flex items-center justify-center">
        <div className="h-6 w-6 rounded-full bg-emerald-500 opacity-20"></div>
      </div>
    </div>
  </div>
);

// Toast Notification
const Toast = ({ message, type, onClose }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, 5000);
    return () => clearTimeout(timer);
  }, [onClose]);

  const configs = {
    success: { bg: 'bg-emerald-50', border: 'border-emerald-500', text: 'text-emerald-800', icon: '✅' },
    error: { bg: 'bg-red-50', border: 'border-red-500', text: 'text-red-800', icon: '❌' },
    warning: { bg: 'bg-amber-50', border: 'border-amber-500', text: 'text-amber-800', icon: '⚠️' },
    info: { bg: 'bg-blue-50', border: 'border-blue-500', text: 'text-blue-800', icon: 'ℹ️' }
  };

  const config = configs[type] || configs.info;

  return (
    <div className={`fixed top-6 right-6 z-[100] max-w-md p-4 border-l-4 rounded-xl shadow-2xl ${config.bg} ${config.border} animate-slide-in backdrop-blur-sm bg-opacity-95`}>
      <div className="flex items-start gap-3">
        <span className="text-xl">{config.icon}</span>
        <div className="flex-1">
          <p className={`text-sm font-medium ${config.text}`}>{message}</p>
        </div>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};

// Image Upload Component - FIXED
const ImageUpload = ({ images, onImagesChange, onRemoveImage, isEditing }) => {
  const [previewUrls, setPreviewUrls] = useState([]);

  useEffect(() => {
    if (images && images.length > 0) {
      const urls = images.map(img => {
        // If it's a File object, create a blob URL
        if (img instanceof File) {
          return URL.createObjectURL(img);
        }
        // If it's a string (existing image URL)
        if (typeof img === 'string') {
          return getImageUrl(img);
        }
        return null;
      }).filter(url => url !== null);
      
      setPreviewUrls(urls);
    } else {
      setPreviewUrls([]);
    }
    
    // Cleanup function to revoke blob URLs
    return () => {
      previewUrls.forEach(url => {
        if (url && url.startsWith('blob:')) {
          URL.revokeObjectURL(url);
        }
      });
    };
  }, [images]);

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files);
    if (files.length > 0) {
      const newImages = [...images, ...files];
      onImagesChange(newImages);
    }
    e.target.value = '';
  };

  const handleRemove = (index) => {
    const newImages = [...images];
    // If it's a File object, revoke the blob URL
    if (newImages[index] instanceof File) {
      const url = previewUrls[index];
      if (url && url.startsWith('blob:')) {
        URL.revokeObjectURL(url);
      }
    }
    newImages.splice(index, 1);
    onImagesChange(newImages);
    
    if (isEditing && index < images.length) {
      onRemoveImage(index);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <label className="flex-1">
          <div className="flex items-center justify-center w-full p-4 border-2 border-dashed border-gray-300 rounded-xl hover:border-emerald-400 transition-all duration-200 cursor-pointer bg-gray-50 hover:bg-emerald-50/50">
            <div className="flex flex-col items-center gap-2">
              <Upload className="h-8 w-8 text-gray-400" />
              <span className="text-sm text-gray-600">Click to upload images</span>
              <span className="text-xs text-gray-400">PNG, JPG, GIF up to 5MB</span>
            </div>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handleFileChange}
              className="hidden"
            />
          </div>
        </label>
      </div>
      
      {previewUrls.length > 0 && (
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
          {previewUrls.map((url, index) => (
            <div key={index} className="relative group">
              <div className="aspect-square rounded-lg overflow-hidden border border-gray-200 bg-gray-50">
                <img
                  src={url}
                  alt={`Product ${index + 1}`}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100"%3E%3Crect width="100" height="100" fill="%23f3f4f6"/%3E%3Ctext x="50" y="50" font-family="Arial" font-size="12" fill="%239ca3af" text-anchor="middle" dy=".3em"%3ENo Image%3C/text%3E%3C/svg%3E';
                  }}
                />
              </div>
              <button
                onClick={() => handleRemove(index)}
                className="absolute -top-2 -right-2 p-1 bg-red-500 text-white rounded-full shadow-lg hover:bg-red-600 transition-colors opacity-0 group-hover:opacity-100"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// Image Gallery Modal
const ImageGalleryModal = ({ images, isOpen, onClose, currentIndex = 0 }) => {
  const [index, setIndex] = useState(currentIndex);
  const [isZoomed, setIsZoomed] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setIndex(currentIndex);
      setIsZoomed(false);
    }
  }, [isOpen, currentIndex]);

  if (!isOpen || !images || images.length === 0) return null;

  const validImages = images
    .filter(img => typeof img === 'string')
    .map(img => getImageUrl(img));
  
  if (validImages.length === 0) return null;

  const currentImage = validImages[index] || validImages[0];

  const handlePrevious = () => {
    setIndex((prev) => (prev === 0 ? validImages.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setIndex((prev) => (prev === validImages.length - 1 ? 0 : prev + 1));
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black bg-opacity-90 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-4xl">
        <button
          onClick={onClose}
          className="absolute -top-12 right-0 text-white hover:text-gray-300 transition-colors"
        >
          <X className="h-8 w-8" />
        </button>
        
        <div className="relative bg-black rounded-2xl overflow-hidden">
          <div className="relative aspect-video flex items-center justify-center">
            <img
              src={currentImage}
              alt={`Product ${index + 1}`}
              className={`object-contain w-full h-full transition-transform duration-300 ${
                isZoomed ? 'scale-150' : 'scale-100'
              }`}
              onError={(e) => {
                e.target.onerror = null;
                e.target.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100"%3E%3Crect width="100" height="100" fill="%23333333"/%3E%3Ctext x="50" y="50" font-family="Arial" font-size="12" fill="%23666666" text-anchor="middle" dy=".3em"%3EImage Not Found%3C/text%3E%3C/svg%3E';
              }}
            />
          </div>
          
          {validImages.length > 1 && (
            <>
              <div className="absolute inset-0 flex items-center justify-between p-4">
                <button
                  onClick={handlePrevious}
                  className="p-2 bg-white/20 hover:bg-white/30 rounded-full transition-colors text-white"
                >
                  <ChevronLeft className="h-6 w-6" />
                </button>
                <button
                  onClick={handleNext}
                  className="p-2 bg-white/20 hover:bg-white/30 rounded-full transition-colors text-white"
                >
                  <ChevronRight className="h-6 w-6" />
                </button>
              </div>
              
              <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex items-center gap-2">
                <button
                  onClick={() => setIsZoomed(!isZoomed)}
                  className="p-2 bg-white/20 hover:bg-white/30 rounded-full transition-colors text-white"
                >
                  {isZoomed ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
                </button>
              </div>
              
              <div className="absolute bottom-4 right-4 text-white text-sm bg-black/50 px-3 py-1 rounded-full">
                {index + 1} / {validImages.length}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

// Product Form Modal - Company ID field removed
const ProductFormModal = ({ 
  isOpen, 
  onClose, 
  onSubmit, 
  editingProduct, 
  loading,
  user 
}) => {
  const [formData, setFormData] = useState({
    product_name: '',
    product_description: '',
    hsn_code: '',
  });
  const [images, setImages] = useState([]);
  const [existingImages, setExistingImages] = useState([]);

  useEffect(() => {
    if (editingProduct) {
      setFormData({
        product_name: editingProduct.product_name || '',
        product_description: editingProduct.product_description || '',
        hsn_code: editingProduct.hsn_code || '',
      });
      const productImages = Array.isArray(editingProduct.product_images) 
        ? editingProduct.product_images.filter(img => typeof img === 'string')
        : [];
      setExistingImages(productImages);
      setImages(productImages);
    } else {
      setFormData({
        product_name: '',
        product_description: '',
        hsn_code: '',
      });
      setImages([]);
      setExistingImages([]);
    }
  }, [editingProduct, isOpen]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleImagesChange = (newImages) => {
    setImages(newImages);
  };

  const handleRemoveImage = (index) => {
    // Handle image removal if needed
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    const submitData = new FormData();
    // Company ID is taken from the logged-in user
    submitData.append('company_id', user?.company_id || 1);
    submitData.append('product_name', formData.product_name);
    submitData.append('product_description', formData.product_description || '');
    submitData.append('hsn_code', formData.hsn_code || '');
    
    const newFiles = images.filter(img => img instanceof File);
    const existingImageUrls = images.filter(img => typeof img === 'string');
    
    if (existingImageUrls.length > 0) {
      submitData.append('existing_images', JSON.stringify(existingImageUrls));
    }
    
    newFiles.forEach(file => {
      submitData.append('product_images', file);
    });
    
    onSubmit(submitData);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl p-8 max-w-2xl w-full my-8 shadow-2xl transform transition-all scale-in">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">
              {editingProduct ? 'Edit Product' : 'Add New Product'}
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              {editingProduct ? 'Update product details and images' : 'Create a new product'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-xl transition-colors"
          >
            <X className="h-5 w-5 text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Product Name <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Tag className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="text"
                name="product_name"
                value={formData.product_name}
                onChange={handleInputChange}
                className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all bg-gray-50 hover:bg-white"
                placeholder="Enter product name"
                required
                autoFocus
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Product Description
            </label>
            <div className="relative">
              <FileText className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
              <textarea
                name="product_description"
                value={formData.product_description}
                onChange={handleInputChange}
                rows="3"
                className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all bg-gray-50 hover:bg-white resize-none"
                placeholder="Enter product description"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              HSN Code
            </label>
            <div className="relative">
              <Hash className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="text"
                name="hsn_code"
                value={formData.hsn_code}
                onChange={handleInputChange}
                className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all bg-gray-50 hover:bg-white"
                placeholder="Enter HSN code"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Product Images
            </label>
            <ImageUpload
              images={images}
              onImagesChange={handleImagesChange}
              onRemoveImage={handleRemoveImage}
              isEditing={!!editingProduct}
            />
            {editingProduct && existingImages.length > 0 && (
              <p className="mt-2 text-xs text-gray-400">
                {existingImages.length} existing images. Add new images to upload more.
              </p>
            )}
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-3 border border-gray-200 rounded-xl text-gray-700 hover:bg-gray-50 transition-all duration-200 font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-4 py-3 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white rounded-xl hover:from-emerald-600 hover:to-emerald-700 transition-all duration-200 font-medium shadow-lg shadow-emerald-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader className="h-4 w-4 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  {editingProduct ? 'Update Product' : 'Create Product'}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Confirm Dialog
const ConfirmDialog = ({ isOpen, onClose, onConfirm, title, message, itemName }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl p-8 max-w-md w-full mx-4 shadow-2xl transform transition-all scale-in">
        <div className="flex items-center justify-center w-20 h-20 mx-auto bg-red-50 rounded-full mb-6">
          <AlertCircle className="h-10 w-10 text-red-500" />
        </div>
        <h3 className="text-xl font-bold text-gray-900 text-center mb-3">{title}</h3>
        <p className="text-gray-600 text-center mb-2">{message}</p>
        {itemName && (
          <p className="text-sm font-medium text-gray-800 text-center bg-gray-50 px-4 py-2 rounded-lg mb-6">
            "{itemName}"
          </p>
        )}
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-3 border border-gray-200 rounded-xl text-gray-700 hover:bg-gray-50 transition-all duration-200 font-medium"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 px-4 py-3 bg-red-500 text-white rounded-xl hover:bg-red-600 transition-all duration-200 font-medium shadow-lg shadow-red-200"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
};

// Statistics Card
const StatCard = ({ icon: Icon, label, value, color, subtitle }) => (
  <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-shadow duration-200">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm text-gray-500 font-medium">{label}</p>
        <p className="text-2xl font-bold text-gray-800 mt-1">{value}</p>
        {subtitle && <p className="text-xs text-gray-400 mt-1">{subtitle}</p>}
      </div>
      <div className={`h-12 w-12 rounded-xl ${color} flex items-center justify-center`}>
        <Icon className="h-6 w-6 text-white" />
      </div>
    </div>
  </div>
);

// Main Component
const ProductManagement = () => {
  const { user } = useContext(AuthContext);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [toast, setToast] = useState(null);
  const [viewMode, setViewMode] = useState('card');
  const [sortField, setSortField] = useState('product_name');
  const [sortDirection, setSortDirection] = useState('asc');
  const [formLoading, setFormLoading] = useState(false);
  const [galleryImages, setGalleryImages] = useState([]);
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [selectedProducts, setSelectedProducts] = useState([]);

  // Fetch Products
  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (user?.company_id) {
        params.company_id = user.company_id;
      }
      if (searchTerm) {
        params.search = searchTerm;
      }
      
      const response = await api.getAll(params);
      if (response.success) {
        const productsWithImages = (response.data || []).map(product => ({
          ...product,
          product_images: Array.isArray(product.product_images) ? product.product_images : []
        }));
        setProducts(productsWithImages);
      } else {
        showToast(response.message || 'Failed to fetch products', 'error');
      }
    } catch (error) {
      console.error('Error fetching products:', error);
      showToast('Error fetching products. Please check console for details.', 'error');
    } finally {
      setLoading(false);
    }
  }, [user, searchTerm]);

  // Create/Update Product
  const handleSubmit = useCallback(async (formData) => {
    setFormLoading(true);
    try {
      let response;
      if (editingProduct) {
        response = await api.update(editingProduct.product_id, formData);
      } else {
        response = await api.create(formData);
      }

      if (response.success) {
        showToast(
          editingProduct ? 'Product updated successfully!' : 'Product created successfully!',
          'success'
        );
        setIsFormOpen(false);
        setEditingProduct(null);
        fetchProducts();
      } else {
        showToast(response.message || 'Operation failed', 'error');
      }
    } catch (error) {
      console.error('Error submitting product:', error);
      showToast('Error processing request', 'error');
    } finally {
      setFormLoading(false);
    }
  }, [editingProduct, fetchProducts]);

  // Delete Product
  const handleDelete = useCallback(async () => {
    if (!deleteTarget) return;
    
    setLoading(true);
    try {
      const response = await api.delete(deleteTarget.product_id);
      if (response.success) {
        showToast('Product deleted successfully!', 'success');
        setDeleteTarget(null);
        fetchProducts();
      } else {
        showToast(response.message || 'Delete failed', 'error');
      }
    } catch (error) {
      console.error('Error deleting product:', error);
      showToast('Error deleting product', 'error');
    } finally {
      setLoading(false);
    }
  }, [deleteTarget, fetchProducts]);

  // Bulk Delete
  const handleBulkDelete = useCallback(async () => {
    if (selectedProducts.length === 0) return;
    
    setLoading(true);
    try {
      const response = await api.bulkDelete(selectedProducts);
      if (response.success) {
        showToast(`${response.deletedCount} products deleted successfully!`, 'success');
        setSelectedProducts([]);
        fetchProducts();
      } else {
        showToast(response.message || 'Bulk delete failed', 'error');
      }
    } catch (error) {
      console.error('Error bulk deleting products:', error);
      showToast('Error deleting products', 'error');
    } finally {
      setLoading(false);
    }
  }, [selectedProducts, fetchProducts]);

  // Edit Product
  const handleEdit = useCallback((product) => {
    setEditingProduct(product);
    setIsFormOpen(true);
  }, []);

  // Sort Products
  const handleSort = useCallback((field) => {
    if (sortField === field) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  }, [sortField]);

  // Show Toast
  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
  }, []);

  // Toggle Product Selection
  const toggleSelection = useCallback((productId) => {
    setSelectedProducts(prev => 
      prev.includes(productId)
        ? prev.filter(id => id !== productId)
        : [...prev, productId]
    );
  }, []);

  // View Product Images
  const viewImages = useCallback((images, index = 0) => {
    if (images && images.length > 0) {
      const validImages = images.filter(img => typeof img === 'string');
      if (validImages.length > 0) {
        setGalleryImages(validImages);
        setGalleryIndex(Math.min(index, validImages.length - 1));
        setIsGalleryOpen(true);
      }
    }
  }, []);

  // Initial Load
  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  // Filter and Sort Products
  const filteredAndSortedProducts = useMemo(() => {
    let items = [...products];
    
    if (searchTerm) {
      items = items.filter(item =>
        item.product_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.product_description && item.product_description.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (item.hsn_code && item.hsn_code.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }
    
    items.sort((a, b) => {
      const aVal = a[sortField] || '';
      const bVal = b[sortField] || '';
      const comparison = String(aVal).localeCompare(String(bVal));
      return sortDirection === 'asc' ? comparison : -comparison;
    });
    
    return items;
  }, [products, searchTerm, sortField, sortDirection]);

  // Calculate stats
  const stats = useMemo(() => {
    const totalProducts = products.length;
    const totalWithImages = products.filter(p => p.product_images && p.product_images.length > 0).length;
    const totalWithDescription = products.filter(p => p.product_description).length;
    
    return { totalProducts, totalWithImages, totalWithDescription };
  }, [products]);

  // Card View
  const CardView = () => (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      {filteredAndSortedProducts.map((product) => {
        const images = product.product_images || [];
        const hasImages = images.length > 0;
        const firstImage = hasImages ? getImageUrl(images[0]) : null;
        
        return (
          <div key={product.product_id} className="bg-white rounded-xl shadow-sm border border-gray-100 hover:shadow-lg transition-all duration-300 group overflow-hidden">
            <div className="relative h-48 bg-gray-100">
              {hasImages && firstImage ? (
                <img
                  src={firstImage}
                  alt={product.product_name}
                  className="w-full h-full object-cover cursor-pointer"
                  onClick={() => viewImages(images, 0)}
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100"%3E%3Crect width="100" height="100" fill="%23f3f4f6"/%3E%3Ctext x="50" y="50" font-family="Arial" font-size="12" fill="%239ca3af" text-anchor="middle" dy=".3em"%3ENo Image%3C/text%3E%3C/svg%3E';
                  }}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <Package className="h-16 w-16 text-gray-300" />
                </div>
              )}
              {hasImages && images.length > 1 && (
                <div className="absolute top-2 right-2 bg-black/60 text-white text-xs px-2 py-1 rounded-full">
                  +{images.length}
                </div>
              )}
              <div className="absolute top-2 left-2 flex gap-1">
                <button
                  onClick={() => handleEdit(product)}
                  className="p-1.5 bg-white rounded-lg shadow-md hover:bg-emerald-50 transition-colors opacity-0 group-hover:opacity-100"
                  title="Edit"
                >
                  <Edit className="h-3.5 w-3.5 text-gray-600" />
                </button>
                <button
                  onClick={() => setDeleteTarget(product)}
                  className="p-1.5 bg-white rounded-lg shadow-md hover:bg-red-50 transition-colors opacity-0 group-hover:opacity-100"
                  title="Delete"
                >
                  <Trash2 className="h-3.5 w-3.5 text-gray-600" />
                </button>
              </div>
              {hasImages && (
                <button
                  onClick={() => viewImages(images, 0)}
                  className="absolute bottom-2 right-2 p-1.5 bg-black/60 text-white rounded-lg hover:bg-black/80 transition-colors opacity-0 group-hover:opacity-100"
                  title="View Gallery"
                >
                  <Eye className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            
            <div className="p-4">
              <h3 className="font-semibold text-gray-900 mb-1 truncate">
                {product.product_name}
              </h3>
              <p className="text-sm text-gray-500 line-clamp-2 h-10">
                {product.product_description || 'No description'}
              </p>
              
              <div className="mt-3 flex items-center justify-between text-xs">
                <span className="px-2 py-1 bg-gray-100 rounded-lg font-mono">
                  {product.hsn_code || 'N/A'}
                </span>
                <span className="text-gray-400 flex items-center gap-1">
                  <Building2 className="h-3 w-3" />
                  #{product.company_id}
                </span>
              </div>
              
              <div className="mt-3 pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-400">
                <span className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {new Date(product.created_at).toLocaleDateString('en-IN')}
                </span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );

  // Table View
  const TableView = () => {
    const toggleSelectAll = () => {
      if (selectedProducts.length === filteredAndSortedProducts.length) {
        setSelectedProducts([]);
      } else {
        setSelectedProducts(filteredAndSortedProducts.map(p => p.product_id));
      }
    };

    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gradient-to-r from-emerald-50 to-white">
              <tr>
                <th className="px-6 py-4 text-left">
                  <input
                    type="checkbox"
                    checked={selectedProducts.length === filteredAndSortedProducts.length && filteredAndSortedProducts.length > 0}
                    onChange={toggleSelectAll}
                    className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                  />
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  #
                </th>
                <th 
                  className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider cursor-pointer hover:text-emerald-600 transition-colors"
                  onClick={() => handleSort('product_name')}
                >
                  <div className="flex items-center gap-1">
                    Product
                    {sortField === 'product_name' && (
                      sortDirection === 'asc' ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />
                    )}
                  </div>
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Images
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  HSN Code
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Company
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Created
                </th>
                <th className="px-6 py-4 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 bg-white">
              {filteredAndSortedProducts.map((product, index) => {
                const images = product.product_images || [];
                const hasImages = images.length > 0 && typeof images[0] === 'string';
                const firstImage = hasImages ? getImageUrl(images[0]) : null;
                
                return (
                  <tr key={product.product_id} className="hover:bg-emerald-50/30 transition-colors group">
                    <td className="px-6 py-4">
                      <input
                        type="checkbox"
                        checked={selectedProducts.includes(product.product_id)}
                        onChange={() => toggleSelection(product.product_id)}
                        className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                      />
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {index + 1}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex-shrink-0 h-12 w-12 rounded-lg bg-gradient-to-br from-emerald-100 to-emerald-200 flex items-center justify-center overflow-hidden">
                          {hasImages && firstImage ? (
                            <img
                              src={firstImage}
                              alt={product.product_name}
                              className="w-full h-full object-cover cursor-pointer"
                              onClick={() => viewImages(images, 0)}
                              onError={(e) => {
                                e.target.onerror = null;
                                e.target.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100"%3E%3Crect width="100" height="100" fill="%23f3f4f6"/%3E%3Ctext x="50" y="50" font-family="Arial" font-size="12" fill="%239ca3af" text-anchor="middle" dy=".3em"%3ENo Image%3C/text%3E%3C/svg%3E';
                              }}
                            />
                          ) : (
                            <Package className="h-5 w-5 text-emerald-600" />
                          )}
                        </div>
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {product.product_name}
                          </div>
                          <div className="text-xs text-gray-500 truncate max-w-xs">
                            {product.product_description || 'No description'}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-1">
                        {hasImages ? (
                          <>
                            <div className="flex -space-x-2">
                              {images.slice(0, 3).map((img, i) => (
                                <div key={i} className="h-8 w-8 rounded-full border-2 border-white overflow-hidden">
                                  <img 
                                    src={getImageUrl(img)} 
                                    alt={`${i}`} 
                                    className="w-full h-full object-cover"
                                    onError={(e) => {
                                      e.target.onerror = null;
                                      e.target.style.display = 'none';
                                    }}
                                  />
                                </div>
                              ))}
                            </div>
                            {images.length > 3 && (
                              <span className="text-xs text-gray-500 ml-1">+{images.length - 3}</span>
                            )}
                            <button
                              onClick={() => viewImages(images, 0)}
                              className="ml-1 p-1 text-gray-400 hover:text-emerald-600 transition-colors"
                            >
                              <Eye className="h-3 w-3" />
                            </button>
                          </>
                        ) : (
                          <span className="text-xs text-gray-400">No images</span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="px-3 py-1 bg-gray-100 rounded-lg text-xs font-mono text-gray-600">
                        {product.hsn_code || 'N/A'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-1">
                        <Building2 className="h-3 w-3 text-gray-400" />
                        <span className="text-sm text-gray-600">
                          #{product.company_id}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <div className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {new Date(product.created_at).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric'
                        })}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => handleEdit(product)}
                          className="p-2 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all duration-200"
                          title="Edit"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(product)}
                          className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all duration-200"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-emerald-50/20 p-4 md:p-8">
      {/* Toast */}
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      {/* Confirm Delete Dialog */}
      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Product"
        message="Are you sure you want to delete this product?"
        itemName={deleteTarget?.product_name}
      />

      {/* Form Modal */}
      <ProductFormModal
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingProduct(null);
        }}
        onSubmit={handleSubmit}
        editingProduct={editingProduct}
        loading={formLoading}
        user={user}
      />

      {/* Image Gallery Modal */}
      <ImageGalleryModal
        images={galleryImages}
        isOpen={isGalleryOpen}
        onClose={() => {
          setIsGalleryOpen(false);
          setGalleryImages([]);
        }}
        currentIndex={galleryIndex}
      />

      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-gray-900 flex items-center gap-3">
                <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600 flex items-center justify-center shadow-lg shadow-emerald-200">
                  <Package className="h-6 w-6 text-white" />
                </div>
                Product Management
              </h1>
              <p className="text-sm text-gray-500 mt-1 ml-1">
                Manage your products and their images
              </p>
            </div>
            <div className="flex items-center gap-3 flex-wrap">
              {selectedProducts.length > 0 && (
                <button
                  onClick={handleBulkDelete}
                  className="px-4 py-2 text-sm bg-red-50 text-red-600 rounded-xl hover:bg-red-100 transition-all duration-200 flex items-center gap-2"
                >
                  <Trash2 className="h-4 w-4" />
                  Delete Selected ({selectedProducts.length})
                </button>
              )}
              <button
                onClick={() => setViewMode(viewMode === 'table' ? 'card' : 'table')}
                className="px-4 py-2 text-sm border border-gray-200 rounded-xl text-gray-600 hover:bg-gray-50 transition-all duration-200 flex items-center gap-2"
              >
                {viewMode === 'table' ? (
                  <>
                    <Grid3x3 className="h-4 w-4" />
                    Card View
                  </>
                ) : (
                  <>
                    <Table2 className="h-4 w-4" />
                    Table View
                  </>
                )}
              </button>
              <button
                onClick={fetchProducts}
                className="px-4 py-2 text-sm border border-gray-200 rounded-xl text-gray-600 hover:bg-gray-50 transition-all duration-200 flex items-center gap-2"
              >
                <RefreshCw className="h-4 w-4" />
                Refresh
              </button>
              <button
                onClick={() => {
                  setEditingProduct(null);
                  setIsFormOpen(true);
                }}
                className="px-6 py-2 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white rounded-xl hover:from-emerald-600 hover:to-emerald-700 transition-all duration-200 shadow-lg shadow-emerald-200 flex items-center gap-2"
              >
                <Plus className="h-4 w-4" />
                Add Product
              </button>
            </div>
          </div>
        </div>

        {/* Statistics */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <StatCard
            icon={Package}
            label="Total Products"
            value={stats.totalProducts}
            color="bg-gradient-to-br from-emerald-500 to-emerald-600"
          />
          <StatCard
            icon={ImageIcon}
            label="With Images"
            value={stats.totalWithImages}
            color="bg-gradient-to-br from-blue-500 to-blue-600"
            subtitle={`${stats.totalProducts > 0 ? Math.round((stats.totalWithImages / stats.totalProducts) * 100) : 0}% have images`}
          />
          <StatCard
            icon={FileText}
            label="With Description"
            value={stats.totalWithDescription}
            color="bg-gradient-to-br from-purple-500 to-purple-600"
            subtitle={`${stats.totalProducts > 0 ? Math.round((stats.totalWithDescription / stats.totalProducts) * 100) : 0}% have description`}
          />
        </div>

        {/* Search */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 mb-8">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by product name, description or HSN code..."
                className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all bg-gray-50 hover:bg-white"
              />
            </div>
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="px-4 py-3 border border-gray-200 rounded-xl text-gray-600 hover:bg-gray-50 transition-all duration-200"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <div className="mt-4 flex items-center justify-between text-sm text-gray-500">
            <span>Showing {filteredAndSortedProducts.length} of {products.length} products</span>
            <span>Last updated: {new Date().toLocaleString()}</span>
          </div>
        </div>

        {/* Content */}
        {loading ? (
          <LoadingSpinner />
        ) : filteredAndSortedProducts.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-16 text-center">
            <div className="h-24 w-24 mx-auto bg-gray-50 rounded-full flex items-center justify-center mb-6">
              <Package className="h-12 w-12 text-gray-300" />
            </div>
            <h3 className="text-xl font-medium text-gray-900 mb-2">No products found</h3>
            <p className="text-gray-500">
              {searchTerm ? 'No products match your search criteria' : 'Start by adding your first product'}
            </p>
            {!searchTerm && (
              <button
                onClick={() => {
                  setEditingProduct(null);
                  setIsFormOpen(true);
                }}
                className="mt-4 px-6 py-2 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white rounded-xl hover:from-emerald-600 hover:to-emerald-700 transition-all duration-200 shadow-lg shadow-emerald-200"
              >
                <Plus className="h-4 w-4 inline mr-2" />
                Add Product
              </button>
            )}
          </div>
        ) : (
          viewMode === 'table' ? <TableView /> : <CardView />
        )}
      </div>

      {/* Custom Animations */}
      <style>{`
        @keyframes slide-in {
          from {
            transform: translateX(100%);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
        @keyframes scale-in {
          from {
            transform: scale(0.9);
            opacity: 0;
          }
          to {
            transform: scale(1);
            opacity: 1;
          }
        }
        .animate-slide-in {
          animation: slide-in 0.3s ease-out;
        }
        .scale-in {
          animation: scale-in 0.2s ease-out;
        }
        .line-clamp-2 {
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
      `}</style>
    </div>
  );
};

export default ProductManagement;