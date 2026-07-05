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
  TrendingUp,
  TrendingDown,
  Clock,
  Building,
  Hash,
  Archive
} from 'lucide-react';
import { AuthContext } from '../../context/AuthContext';

const API_BASE_URL = import.meta.env.VITE_API_URL;

const api = {
  getAll: async () => {
    const response = await fetch(`${API_BASE_URL}/raw-materials`);
    return response.json();
  },
  create: async (data) => {
    const response = await fetch(`${API_BASE_URL}/raw-materials`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return response.json();
  },
  update: async (id, data) => {
    const response = await fetch(`${API_BASE_URL}/raw-materials/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return response.json();
  },
  delete: async (id) => {
    const response = await fetch(`${API_BASE_URL}/raw-materials/${id}`, {
      method: 'DELETE',
    });
    return response.json();
  },
  search: async (searchTerm) => {
    const response = await fetch(`${API_BASE_URL}/raw-materials/search?searchTerm=${searchTerm}`);
    return response.json();
  },
};

// Loading Spinner Component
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

// Toast Notification Component
const Toast = ({ message, type, onClose }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, 5000);
    return () => clearTimeout(timer);
  }, [onClose]);

  const bgColor = type === 'success' ? 'bg-emerald-50 border-emerald-500' : 
                  type === 'error' ? 'bg-red-50 border-red-500' : 
                  'bg-blue-50 border-blue-500';
  
  const textColor = type === 'success' ? 'text-emerald-800' : 
                    type === 'error' ? 'text-red-800' : 
                    'text-blue-800';

  const icon = type === 'success' ? '✅' : type === 'error' ? '❌' : 'ℹ️';

  return (
    <div className={`fixed top-6 right-6 z-50 max-w-md p-4 border-l-4 rounded-xl shadow-2xl ${bgColor} animate-slide-in backdrop-blur-sm bg-opacity-95`}>
      <div className="flex items-start gap-3">
        <span className="text-xl">{icon}</span>
        <div className="flex-1">
          <p className={`text-sm font-medium ${textColor}`}>{message}</p>
        </div>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};

// Confirm Dialog Component
const ConfirmDialog = ({ isOpen, onClose, onConfirm, title, message, materialName }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl p-8 max-w-md w-full mx-4 shadow-2xl transform transition-all scale-in">
        <div className="flex items-center justify-center w-20 h-20 mx-auto bg-red-50 rounded-full mb-6">
          <AlertCircle className="h-10 w-10 text-red-500" />
        </div>
        <h3 className="text-xl font-bold text-gray-900 text-center mb-3">{title}</h3>
        <p className="text-gray-600 text-center mb-2">{message}</p>
        {materialName && (
          <p className="text-sm font-medium text-gray-800 text-center bg-gray-50 px-4 py-2 rounded-lg mb-6">
            "{materialName}"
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
            Delete Material
          </button>
        </div>
      </div>
    </div>
  );
};

// Statistics Card Component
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

// Form Modal Component - Extracted to prevent re-renders
const FormModal = ({ 
  isOpen, 
  onClose, 
  onSubmit, 
  editingMaterial, 
  loading,
  initialData 
}) => {
  const [formData, setFormData] = useState({
    raw_material_name: '',
    hsn_code: '',
    minimum_stock_level: 0,
  });

  // Reset form when editing material changes or modal opens
  useEffect(() => {
    if (editingMaterial) {
      setFormData({
        raw_material_name: editingMaterial.raw_material_name || '',
        hsn_code: editingMaterial.hsn_code || '',
        minimum_stock_level: editingMaterial.inventory?.minimum_stock_level || 0,
      });
    } else {
      setFormData({
        raw_material_name: '',
        hsn_code: '',
        minimum_stock_level: 0,
      });
    }
  }, [editingMaterial, isOpen]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'minimum_stock_level' ? parseFloat(value) || 0 : value
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(formData);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl p-8 max-w-md w-full shadow-2xl transform transition-all scale-in">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">
              {editingMaterial ? 'Edit Material' : 'Add New Material'}
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              {editingMaterial ? 'Update material details' : 'Create a new raw material'}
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
              Material Name <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Package className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="text"
                name="raw_material_name"
                value={formData.raw_material_name}
                onChange={handleInputChange}
                className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all bg-gray-50 hover:bg-white"
                placeholder="Enter material name"
                required
                autoFocus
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
                placeholder="Enter HSN code (e.g., 4403)"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Minimum Stock Level
            </label>
            <div className="relative">
              <TrendingDown className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="number"
                name="minimum_stock_level"
                value={formData.minimum_stock_level}
                onChange={handleInputChange}
                className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all bg-gray-50 hover:bg-white"
                placeholder="Enter minimum stock level"
                min="0"
                step="0.01"
              />
            </div>
            <p className="mt-1 text-xs text-gray-400">Alert when stock falls below this level</p>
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
              className="flex-1 px-4 py-3 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white rounded-xl hover:from-emerald-600 hover:to-emerald-700 transition-all duration-200 font-medium shadow-lg shadow-emerald-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  Processing...
                </span>
              ) : (
                editingMaterial ? 'Update Material' : 'Create Material'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Main Component
const RawMaterialManagement = () => {
  const { user } = useContext(AuthContext);
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingMaterial, setEditingMaterial] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [toast, setToast] = useState(null);
  const [sortField, setSortField] = useState('raw_material_id');
  const [sortDirection, setSortDirection] = useState('desc');
  const [viewMode, setViewMode] = useState('table');
  const [formLoading, setFormLoading] = useState(false);

  // Fetch Materials
  const fetchMaterials = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.getAll();
      if (response.success) {
        setMaterials(response.data);
      } else {
        showToast(response.message || 'Failed to fetch materials', 'error');
      }
    } catch (error) {
      showToast('Error fetching materials', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  // Search Materials
  const searchMaterials = useCallback(async () => {
    if (!searchTerm.trim()) {
      fetchMaterials();
      return;
    }
    
    setLoading(true);
    try {
      const response = await api.search(searchTerm);
      if (response.success) {
        setMaterials(response.data);
      } else {
        showToast(response.message || 'Search failed', 'error');
      }
    } catch (error) {
      showToast('Error searching materials', 'error');
    } finally {
      setLoading(false);
    }
  }, [searchTerm, fetchMaterials]);

  // Create/Update Material
  const handleSubmit = useCallback(async (formData) => {
    setFormLoading(true);
    try {
      const submitData = {
        ...formData,
        company_id: user?.company_id ,
      };

      let response;
      if (editingMaterial) {
        response = await api.update(editingMaterial.raw_material_id, submitData);
      } else {
        response = await api.create(submitData);
      }

      if (response.success) {
        showToast(
          editingMaterial ? 'Material updated successfully!' : 'Material created successfully!',
          'success'
        );
        setIsFormOpen(false);
        setEditingMaterial(null);
        fetchMaterials();
      } else {
        showToast(response.message || 'Operation failed', 'error');
      }
    } catch (error) {
      showToast('Error processing request', 'error');
    } finally {
      setFormLoading(false);
    }
  }, [editingMaterial, user, fetchMaterials]);

  // Delete Material
  const handleDelete = useCallback(async () => {
    if (!deleteTarget) return;
    
    setLoading(true);
    try {
      const response = await api.delete(deleteTarget.raw_material_id);
      if (response.success) {
        showToast('Material deleted successfully!', 'success');
        setDeleteTarget(null);
        fetchMaterials();
      } else {
        showToast(response.message || 'Delete failed', 'error');
      }
    } catch (error) {
      showToast('Error deleting material', 'error');
    } finally {
      setLoading(false);
    }
  }, [deleteTarget, fetchMaterials]);

  // Edit Material
  const handleEdit = useCallback((material) => {
    setEditingMaterial(material);
    setIsFormOpen(true);
  }, []);

  // Sort Materials
  const handleSort = useCallback((field) => {
    if (sortField === field) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  }, [sortField]);

  // Toast Helper
  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
  }, []);

  useEffect(() => {
    fetchMaterials();
  }, [fetchMaterials]);

  // Calculate statistics
  const totalMaterials = materials.length;
  const totalStock = useMemo(() => 
    materials.reduce((sum, m) => sum + (m.inventory?.stock_quantity || 0), 0),
    [materials]
  );
  const lowStockItems = useMemo(() => 
    materials.filter(m => 
      (m.inventory?.stock_quantity || 0) <= (m.inventory?.minimum_stock_level || 0)
    ).length,
    [materials]
  );

  // Filter and Sort Materials
  const filteredAndSortedMaterials = useMemo(() => {
    return [...materials]
      .filter(material => 
        material.raw_material_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (material.hsn_code && material.hsn_code.toLowerCase().includes(searchTerm.toLowerCase()))
      )
      .sort((a, b) => {
        const aVal = a[sortField] || '';
        const bVal = b[sortField] || '';
        const comparison = String(aVal).localeCompare(String(bVal));
        return sortDirection === 'asc' ? comparison : -comparison;
      });
  }, [materials, searchTerm, sortField, sortDirection]);

  // Table View
  const TableView = useMemo(() => {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gradient-to-r from-emerald-50 to-white">
              <tr>
                <th 
                  className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider cursor-pointer hover:text-emerald-600 transition-colors"
                  onClick={() => handleSort('raw_material_id')}
                >
                  <div className="flex items-center gap-1">
                    ID
                    {sortField === 'raw_material_id' && (
                      sortDirection === 'asc' ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />
                    )}
                  </div>
                </th>
                <th 
                  className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider cursor-pointer hover:text-emerald-600 transition-colors"
                  onClick={() => handleSort('raw_material_name')}
                >
                  <div className="flex items-center gap-1">
                    Material Name
                    {sortField === 'raw_material_name' && (
                      sortDirection === 'asc' ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />
                    )}
                  </div>
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  HSN Code
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Stock
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Min Level
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Status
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
              {filteredAndSortedMaterials.map((material) => {
                const stock = material.inventory?.stock_quantity || 0;
                const minLevel = material.inventory?.minimum_stock_level || 0;
                const isLowStock = stock <= minLevel && stock > 0;
                const isOutOfStock = stock === 0;
                
                return (
                  <tr key={material.raw_material_id} className="hover:bg-emerald-50/30 transition-colors group">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      #{material.raw_material_id}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <div className="flex-shrink-0 h-10 w-10 rounded-lg bg-gradient-to-br from-emerald-100 to-emerald-200 flex items-center justify-center">
                          <Package className="h-5 w-5 text-emerald-600" />
                        </div>
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {material.raw_material_name}
                          </div>
                          <div className="text-xs text-gray-500 flex items-center gap-1">
                            <Building className="h-3 w-3" />
                            Company: {material.inventory?.company_id || 'N/A'}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="px-3 py-1 bg-gray-100 rounded-lg text-xs font-mono text-gray-600">
                        {material.hsn_code || 'N/A'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`font-semibold ${stock > 0 ? 'text-emerald-600' : 'text-gray-400'}`}>
                        {stock}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-sm text-gray-600">
                        {minLevel}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {isOutOfStock ? (
                        <span className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-xs font-medium flex items-center gap-1 w-fit">
                          <AlertCircle className="h-3 w-3" />
                          Out of Stock
                        </span>
                      ) : isLowStock ? (
                        <span className="px-3 py-1 bg-amber-100 text-amber-700 rounded-full text-xs font-medium flex items-center gap-1 w-fit">
                          <TrendingDown className="h-3 w-3" />
                          Low Stock
                        </span>
                      ) : (
                        <span className="px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-xs font-medium flex items-center gap-1 w-fit">
                          <TrendingUp className="h-3 w-3" />
                          In Stock
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <div className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {new Date(material.created_at).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric'
                        })}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => handleEdit(material)}
                          className="p-2 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all duration-200"
                          title="Edit"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(material)}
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
  }, [filteredAndSortedMaterials, sortField, sortDirection, handleSort, handleEdit]);

  // Card View
  const CardView = useMemo(() => {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {filteredAndSortedMaterials.map((material) => {
          const stock = material.inventory?.stock_quantity || 0;
          const minLevel = material.inventory?.minimum_stock_level || 0;
          const isLowStock = stock <= minLevel && stock > 0;
          const isOutOfStock = stock === 0;

          return (
            <div key={material.raw_material_id} className="bg-white rounded-xl shadow-sm border border-gray-100 hover:shadow-lg transition-all duration-300 group overflow-hidden">
              <div className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-emerald-100 to-emerald-200 flex items-center justify-center">
                      <Package className="h-6 w-6 text-emerald-600" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">
                        {material.raw_material_name}
                      </h3>
                      <p className="text-xs text-gray-500 flex items-center gap-1">
                        <Hash className="h-3 w-3" />
                        ID: #{material.raw_material_id}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => handleEdit(material)}
                      className="p-2 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                    >
                      <Edit className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => setDeleteTarget(material)}
                      className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm py-2 border-b border-gray-50">
                    <span className="text-gray-500 flex items-center gap-1">
                      <Hash className="h-3 w-3" />
                      HSN Code
                    </span>
                    <span className="font-mono font-medium text-gray-700">
                      {material.hsn_code || 'N/A'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm py-2 border-b border-gray-50">
                    <span className="text-gray-500 flex items-center gap-1">
                      <Package className="h-3 w-3" />
                      Stock Quantity
                    </span>
                    <span className={`font-semibold ${stock > 0 ? 'text-emerald-600' : 'text-gray-400'}`}>
                      {stock}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm py-2 border-b border-gray-50">
                    <span className="text-gray-500 flex items-center gap-1">
                      <TrendingDown className="h-3 w-3" />
                      Min Stock Level
                    </span>
                    <span className="font-medium text-amber-600">
                      {minLevel}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm py-2">
                    <span className="text-gray-500 flex items-center gap-1">
                      <Building className="h-3 w-3" />
                      Company
                    </span>
                    <span className="font-medium text-gray-700">
                      #{material.inventory?.company_id || 'N/A'}
                    </span>
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t border-gray-100 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {isOutOfStock ? (
                      <span className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-xs font-medium flex items-center gap-1">
                        <AlertCircle className="h-3 w-3" />
                        Out of Stock
                      </span>
                    ) : isLowStock ? (
                      <span className="px-3 py-1 bg-amber-100 text-amber-700 rounded-full text-xs font-medium flex items-center gap-1">
                        <TrendingDown className="h-3 w-3" />
                        Low Stock
                      </span>
                    ) : (
                      <span className="px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-xs font-medium flex items-center gap-1">
                        <TrendingUp className="h-3 w-3" />
                        In Stock
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-gray-400">
                    <Clock className="h-3 w-3" />
                    {new Date(material.created_at).toLocaleDateString('en-IN')}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  }, [filteredAndSortedMaterials, handleEdit]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-emerald-50/20 p-4 md:p-8">
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Material"
        message="Are you sure you want to delete this material?"
        materialName={deleteTarget?.raw_material_name}
      />

      <FormModal
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingMaterial(null);
        }}
        onSubmit={handleSubmit}
        editingMaterial={editingMaterial}
        loading={formLoading}
      />

      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-gray-900 flex items-center gap-3">
                <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600 flex items-center justify-center shadow-lg shadow-emerald-200">
                  <Layers className="h-6 w-6 text-white" />
                </div>
                Raw Materials
              </h1>
              <p className="text-sm text-gray-500 mt-1 ml-1">
                Manage and track your raw materials inventory
              </p>
            </div>
            <div className="flex items-center gap-3 flex-wrap">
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
                onClick={fetchMaterials}
                className="px-4 py-2 text-sm border border-gray-200 rounded-xl text-gray-600 hover:bg-gray-50 transition-all duration-200 flex items-center gap-2"
              >
                <RefreshCw className="h-4 w-4" />
                Refresh
              </button>
              <button
                onClick={() => {
                  setEditingMaterial(null);
                  setIsFormOpen(true);
                }}
                className="px-6 py-2 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white rounded-xl hover:from-emerald-600 hover:to-emerald-700 transition-all duration-200 shadow-lg shadow-emerald-200 flex items-center gap-2"
              >
                <Plus className="h-4 w-4" />
                Add Material
              </button>
            </div>
          </div>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <StatCard
            icon={Package}
            label="Total Materials"
            value={totalMaterials}
            color="bg-gradient-to-br from-emerald-500 to-emerald-600"
            subtitle={`${filteredAndSortedMaterials.length} visible`}
          />
          <StatCard
            icon={Archive}
            label="Total Stock Units"
            value={totalStock}
            color="bg-gradient-to-br from-blue-500 to-blue-600"
          />
          <StatCard
            icon={AlertCircle}
            label="Low Stock Items"
            value={lowStockItems}
            color="bg-gradient-to-br from-amber-500 to-amber-600"
            subtitle={lowStockItems > 0 ? 'Needs attention' : 'All stocked'}
          />
        </div>

        {/* Search and Filters */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 mb-8">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && searchMaterials()}
                placeholder="Search by material name or HSN code..."
                className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all bg-gray-50 hover:bg-white"
              />
            </div>
            <button
              onClick={searchMaterials}
              className="px-6 py-3 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white rounded-xl hover:from-emerald-600 hover:to-emerald-700 transition-all duration-200 shadow-lg shadow-emerald-200 flex items-center gap-2"
            >
              <Search className="h-4 w-4" />
              Search
            </button>
            {searchTerm && (
              <button
                onClick={() => {
                  setSearchTerm('');
                  fetchMaterials();
                }}
                className="px-4 py-3 border border-gray-200 rounded-xl text-gray-600 hover:bg-gray-50 transition-all duration-200"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Content */}
        {loading ? (
          <LoadingSpinner />
        ) : filteredAndSortedMaterials.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-16 text-center">
            <div className="h-24 w-24 mx-auto bg-gray-50 rounded-full flex items-center justify-center mb-6">
              <Package className="h-12 w-12 text-gray-300" />
            </div>
            <h3 className="text-xl font-medium text-gray-900 mb-2">No materials found</h3>
            <p className="text-gray-500 mb-6">
              {searchTerm ? 'No results match your search criteria' : 'Start by adding your first raw material'}
            </p>
            {!searchTerm && (
              <button
                onClick={() => {
                  setEditingMaterial(null);
                  setIsFormOpen(true);
                }}
                className="px-6 py-3 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white rounded-xl hover:from-emerald-600 hover:to-emerald-700 transition-all duration-200 shadow-lg shadow-emerald-200"
              >
                <Plus className="h-4 w-4 inline mr-2" />
                Add Material
              </button>
            )}
          </div>
        ) : (
          viewMode === 'table' ? TableView : CardView
        )}
      </div>

      {/* Custom Animations */}
      <style jsx>{`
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
      `}</style>
    </div>
  );
};

export default RawMaterialManagement;