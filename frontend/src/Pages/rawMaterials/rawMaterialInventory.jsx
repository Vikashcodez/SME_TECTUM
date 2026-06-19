import React, { useState, useEffect, useContext, useCallback, useMemo } from 'react';
import { 
  Package, 
  Search, 
  Building2, 
  Layers, 
  RefreshCw,
  TrendingUp,
  TrendingDown,
  Clock,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Grid3x3,
  Table2,
  Filter,
  X,
  Eye,
  Download,
  Printer,
  BarChart3,
  Warehouse,
  AlertTriangle,
  CheckCircle,
  MinusCircle,
  DollarSign,
  Users,
  ShoppingBag,
  Truck,
  Hash  // <-- Added Hash import
} from 'lucide-react';
import { AuthContext } from '../../context/AuthContext';

const API_BASE_URL = 'http://localhost:5000/api';

// API Service
const api = {
  getAll: async () => {
    const response = await fetch(`${API_BASE_URL}/raw-material-inventory`);
    return response.json();
  },
  getByCompany: async (companyId) => {
    const response = await fetch(`${API_BASE_URL}/raw-material-inventory/company/${companyId}`);
    return response.json();
  },
  getSummary: async () => {
    const response = await fetch(`${API_BASE_URL}/raw-material-inventory/summary`);
    return response.json();
  },
  getFiltered: async (filters) => {
    const params = new URLSearchParams(filters).toString();
    const response = await fetch(`${API_BASE_URL}/raw-material-inventory/filter?${params}`);
    return response.json();
  },
  getByMaterial: async (materialId) => {
    const response = await fetch(`${API_BASE_URL}/raw-material-inventory/material/${materialId}`);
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
    <div className={`fixed top-6 right-6 z-50 max-w-md p-4 border-l-4 rounded-xl shadow-2xl ${config.bg} ${config.border} animate-slide-in backdrop-blur-sm bg-opacity-95`}>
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

// Statistics Card
const StatCard = ({ icon: Icon, label, value, subtitle, color, trend, trendValue }) => (
  <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-all duration-200 group">
    <div className="flex items-center justify-between">
      <div className="flex-1">
        <p className="text-sm text-gray-500 font-medium">{label}</p>
        <p className="text-2xl font-bold text-gray-800 mt-1">{value}</p>
        {subtitle && <p className="text-xs text-gray-400 mt-1">{subtitle}</p>}
        {trend && (
          <div className="flex items-center gap-1 mt-2">
            {trend === 'up' ? (
              <TrendingUp className="h-3 w-3 text-emerald-500" />
            ) : trend === 'down' ? (
              <TrendingDown className="h-3 w-3 text-red-500" />
            ) : null}
            <span className={`text-xs font-medium ${trend === 'up' ? 'text-emerald-600' : 'text-red-600'}`}>
              {trendValue}
            </span>
          </div>
        )}
      </div>
      <div className={`h-12 w-12 rounded-xl ${color} flex items-center justify-center group-hover:scale-110 transition-transform duration-200`}>
        <Icon className="h-6 w-6 text-white" />
      </div>
    </div>
  </div>
);

// Stock Status Badge
const StockStatusBadge = ({ stock, minLevel }) => {
  const stockNum = parseFloat(stock) || 0;
  const minNum = parseFloat(minLevel) || 0;
  
  if (stockNum === 0) {
    return (
      <span className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-xs font-medium flex items-center gap-1 w-fit">
        <AlertCircle className="h-3 w-3" />
        Out of Stock
      </span>
    );
  } else if (stockNum <= minNum) {
    return (
      <span className="px-3 py-1 bg-amber-100 text-amber-700 rounded-full text-xs font-medium flex items-center gap-1 w-fit">
        <AlertTriangle className="h-3 w-3" />
        Low Stock
      </span>
    );
  } else if (stockNum <= minNum * 1.5) {
    return (
      <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium flex items-center gap-1 w-fit">
        <MinusCircle className="h-3 w-3" />
        Moderate
      </span>
    );
  } else {
    return (
      <span className="px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-xs font-medium flex items-center gap-1 w-fit">
        <CheckCircle className="h-3 w-3" />
        In Stock
      </span>
    );
  }
};

// Filter Modal
const FilterModal = ({ isOpen, onClose, onApply, currentFilters }) => {
  const [filters, setFilters] = useState({
    stock_status: currentFilters?.stock_status || '',
    search_term: currentFilters?.search_term || '',
    company_id: currentFilters?.company_id || '',
  });

  useEffect(() => {
    if (isOpen) {
      setFilters({
        stock_status: currentFilters?.stock_status || '',
        search_term: currentFilters?.search_term || '',
        company_id: currentFilters?.company_id || '',
      });
    }
  }, [isOpen, currentFilters]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl p-8 max-w-md w-full shadow-2xl transform transition-all scale-in">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Filter Inventory</h2>
            <p className="text-sm text-gray-500 mt-1">Narrow down your inventory view</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-xl transition-colors">
            <X className="h-5 w-5 text-gray-500" />
          </button>
        </div>

        <div className="space-y-5">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Stock Status
            </label>
            <select
              value={filters.stock_status}
              onChange={(e) => setFilters({ ...filters, stock_status: e.target.value })}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all bg-gray-50 hover:bg-white"
            >
              <option value="">All Status</option>
              <option value="in_stock">In Stock</option>
              <option value="low">Low Stock</option>
              <option value="out_of_stock">Out of Stock</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Search Term
            </label>
            <input
              type="text"
              value={filters.search_term}
              onChange={(e) => setFilters({ ...filters, search_term: e.target.value })}
              placeholder="Search by name or HSN code..."
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all bg-gray-50 hover:bg-white"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Company ID
            </label>
            <input
              type="number"
              value={filters.company_id}
              onChange={(e) => setFilters({ ...filters, company_id: e.target.value })}
              placeholder="Enter company ID..."
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all bg-gray-50 hover:bg-white"
            />
          </div>

          <div className="flex gap-3 pt-4">
            <button
              onClick={() => {
                setFilters({ stock_status: '', search_term: '', company_id: '' });
                onApply({ stock_status: '', search_term: '', company_id: '' });
              }}
              className="flex-1 px-4 py-3 border border-gray-200 rounded-xl text-gray-700 hover:bg-gray-50 transition-all duration-200 font-medium"
            >
              Clear All
            </button>
            <button
              onClick={() => onApply(filters)}
              className="flex-1 px-4 py-3 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white rounded-xl hover:from-emerald-600 hover:to-emerald-700 transition-all duration-200 font-medium shadow-lg shadow-emerald-200"
            >
              Apply Filters
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// Main Component
const RawMaterialInventory = () => {
  const { user } = useContext(AuthContext);
  const [inventory, setInventory] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({});
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [viewMode, setViewMode] = useState('table');
  const [sortField, setSortField] = useState('raw_material_name');
  const [sortDirection, setSortDirection] = useState('asc');
  const [toast, setToast] = useState(null);
  const [selectedItem, setSelectedItem] = useState(null);

  // Fetch Inventory
  const fetchInventory = useCallback(async () => {
    setLoading(true);
    try {
      let response;
      if (user?.company_id) {
        response = await api.getByCompany(user.company_id);
      } else {
        response = await api.getAll();
      }
      
      if (response.success) {
        // Handle both response formats
        const inventoryData = response.data?.inventory || response.data || [];
        setInventory(inventoryData);
        if (response.data?.summary) {
          setSummary(response.data.summary);
        }
      } else {
        showToast(response.message || 'Failed to fetch inventory', 'error');
      }
    } catch (error) {
      showToast('Error fetching inventory', 'error');
    } finally {
      setLoading(false);
    }
  }, [user]);

  // Fetch Summary
  const fetchSummary = useCallback(async () => {
    try {
      const response = await api.getSummary();
      if (response.success) {
        setSummary(response.data.summary);
      }
    } catch (error) {
      console.error('Error fetching summary:', error);
    }
  }, []);

  // Fetch with Filters
  const fetchWithFilters = useCallback(async (filterParams) => {
    setLoading(true);
    try {
      const response = await api.getFiltered(filterParams);
      if (response.success) {
        setInventory(response.data || []);
      } else {
        showToast(response.message || 'Failed to fetch filtered inventory', 'error');
      }
    } catch (error) {
      showToast('Error fetching filtered inventory', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  // Apply Filters
  const applyFilters = useCallback((newFilters) => {
    setFilters(newFilters);
    setIsFilterOpen(false);
    
    const activeFilters = {};
    if (newFilters.stock_status) activeFilters.stock_status = newFilters.stock_status;
    if (newFilters.search_term) activeFilters.search_term = newFilters.search_term;
    if (newFilters.company_id) activeFilters.company_id = newFilters.company_id;
    
    if (Object.keys(activeFilters).length > 0) {
      fetchWithFilters(activeFilters);
    } else {
      fetchInventory();
    }
  }, [fetchWithFilters, fetchInventory]);

  // Clear Filters
  const clearFilters = useCallback(() => {
    setFilters({});
    setSearchTerm('');
    fetchInventory();
  }, [fetchInventory]);

  // Show Toast
  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
  }, []);

  // Sort Inventory
  const handleSort = useCallback((field) => {
    if (sortField === field) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  }, [sortField]);

  // Initial Load
  useEffect(() => {
    fetchInventory();
    if (!user?.company_id) {
      fetchSummary();
    }
  }, [fetchInventory, fetchSummary, user]);

  // Filter and Sort Inventory
  const filteredAndSortedInventory = useMemo(() => {
    let items = [...inventory];
    
    // Search filter
    if (searchTerm) {
      items = items.filter(item =>
        item.raw_material_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.hsn_code && item.hsn_code.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }
    
    // Sort
    items.sort((a, b) => {
      const aVal = a[sortField] || '';
      const bVal = b[sortField] || '';
      const comparison = String(aVal).localeCompare(String(bVal));
      return sortDirection === 'asc' ? comparison : -comparison;
    });
    
    return items;
  }, [inventory, searchTerm, sortField, sortDirection]);

  // Calculate stats
  const stats = useMemo(() => {
    const totalItems = filteredAndSortedInventory.length;
    const totalStock = filteredAndSortedInventory.reduce((sum, item) => 
      sum + parseFloat(item.stock_quantity || 0), 0
    );
    const lowStock = filteredAndSortedInventory.filter(item => 
      parseFloat(item.stock_quantity) <= parseFloat(item.minimum_stock_level)
    ).length;
    const outOfStock = filteredAndSortedInventory.filter(item => 
      parseFloat(item.stock_quantity) === 0
    ).length;
    
    return { totalItems, totalStock, lowStock, outOfStock };
  }, [filteredAndSortedInventory]);

  // Table View
  const TableView = useMemo(() => (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gradient-to-r from-emerald-50 to-white">
            <tr>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                #
              </th>
              <th 
                className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider cursor-pointer hover:text-emerald-600 transition-colors"
                onClick={() => handleSort('raw_material_name')}
              >
                <div className="flex items-center gap-1">
                  Material
                  {sortField === 'raw_material_name' && (
                    sortDirection === 'asc' ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />
                  )}
                </div>
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                HSN Code
              </th>
              <th 
                className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider cursor-pointer hover:text-emerald-600 transition-colors"
                onClick={() => handleSort('stock_quantity')}
              >
                <div className="flex items-center gap-1">
                  Stock
                  {sortField === 'stock_quantity' && (
                    sortDirection === 'asc' ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />
                  )}
                </div>
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                Min Level
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                Company
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                Updated
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 bg-white">
            {filteredAndSortedInventory.map((item, index) => (
              <tr key={item.inventory_id} className="hover:bg-emerald-50/30 transition-colors group">
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {index + 1}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center gap-3">
                    <div className="flex-shrink-0 h-10 w-10 rounded-lg bg-gradient-to-br from-emerald-100 to-emerald-200 flex items-center justify-center">
                      <Package className="h-5 w-5 text-emerald-600" />
                    </div>
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        {item.raw_material_name}
                      </div>
                      <div className="text-xs text-gray-500">
                        ID: #{item.material_id}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className="px-3 py-1 bg-gray-100 rounded-lg text-xs font-mono text-gray-600">
                    {item.hsn_code || 'N/A'}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`font-semibold ${parseFloat(item.stock_quantity) > 0 ? 'text-emerald-600' : 'text-gray-400'}`}>
                    {parseFloat(item.stock_quantity).toFixed(2)}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className="text-sm text-gray-600">
                    {parseFloat(item.minimum_stock_level).toFixed(2)}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <StockStatusBadge stock={item.stock_quantity} minLevel={item.minimum_stock_level} />
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center gap-1">
                    <Building2 className="h-3 w-3 text-gray-400" />
                    <span className="text-sm text-gray-600">
                      #{item.company_id}
                    </span>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  <div className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {new Date(item.updated_at).toLocaleDateString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric'
                    })}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  ), [filteredAndSortedInventory, sortField, sortDirection, handleSort]);

  // Card View
  const CardView = useMemo(() => (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
      {filteredAndSortedInventory.map((item) => (
        <div key={item.inventory_id} className="bg-white rounded-xl shadow-sm border border-gray-100 hover:shadow-lg transition-all duration-300 group overflow-hidden">
          <div className="p-6">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-emerald-100 to-emerald-200 flex items-center justify-center">
                  <Package className="h-6 w-6 text-emerald-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">
                    {item.raw_material_name}
                  </h3>
                  <p className="text-xs text-gray-500 flex items-center gap-1">
                    <Building2 className="h-3 w-3" />
                    Company #{item.company_id}
                  </p>
                </div>
              </div>
              <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                <span className="text-xs text-gray-400">
                  ID: #{item.inventory_id}
                </span>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between text-sm py-2 border-b border-gray-50">
                <span className="text-gray-500 flex items-center gap-1">
                  <Package className="h-3 w-3" />
                  Stock Quantity
                </span>
                <span className={`font-semibold ${parseFloat(item.stock_quantity) > 0 ? 'text-emerald-600' : 'text-gray-400'}`}>
                  {parseFloat(item.stock_quantity).toFixed(2)}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm py-2 border-b border-gray-50">
                <span className="text-gray-500 flex items-center gap-1">
                  <AlertTriangle className="h-3 w-3" />
                  Minimum Stock Level
                </span>
                <span className="font-medium text-amber-600">
                  {parseFloat(item.minimum_stock_level).toFixed(2)}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm py-2 border-b border-gray-50">
                <span className="text-gray-500 flex items-center gap-1">
                  <Hash className="h-3 w-3" />
                  HSN Code
                </span>
                <span className="font-mono font-medium text-gray-700">
                  {item.hsn_code || 'N/A'}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm py-2">
                <span className="text-gray-500 flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  Updated
                </span>
                <span className="text-sm text-gray-500">
                  {new Date(item.updated_at).toLocaleDateString('en-IN')}
                </span>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-gray-100">
              <StockStatusBadge stock={item.stock_quantity} minLevel={item.minimum_stock_level} />
            </div>
          </div>
        </div>
      ))}
    </div>
  ), [filteredAndSortedInventory]);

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

      {/* Filter Modal */}
      <FilterModal
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        onApply={applyFilters}
        currentFilters={filters}
      />

      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-gray-900 flex items-center gap-3">
                <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600 flex items-center justify-center shadow-lg shadow-emerald-200">
                  <Warehouse className="h-6 w-6 text-white" />
                </div>
                Raw Material Inventory
              </h1>
              <p className="text-sm text-gray-500 mt-1 ml-1">
                Track and manage your raw material stock levels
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
                onClick={() => setIsFilterOpen(true)}
                className="px-4 py-2 text-sm border border-gray-200 rounded-xl text-gray-600 hover:bg-gray-50 transition-all duration-200 flex items-center gap-2"
              >
                <Filter className="h-4 w-4" />
                Filters
                {Object.keys(filters).length > 0 && (
                  <span className="ml-1 px-2 py-0.5 bg-emerald-100 text-emerald-700 rounded-full text-xs font-medium">
                    {Object.keys(filters).length}
                  </span>
                )}
              </button>
              <button
                onClick={fetchInventory}
                className="px-4 py-2 text-sm border border-gray-200 rounded-xl text-gray-600 hover:bg-gray-50 transition-all duration-200 flex items-center gap-2"
              >
                <RefreshCw className="h-4 w-4" />
                Refresh
              </button>
              {Object.keys(filters).length > 0 && (
                <button
                  onClick={clearFilters}
                  className="px-4 py-2 text-sm bg-red-50 text-red-600 rounded-xl hover:bg-red-100 transition-all duration-200 flex items-center gap-2"
                >
                  <X className="h-4 w-4" />
                  Clear Filters
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Statistics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard
            icon={Package}
            label="Total Items"
            value={stats.totalItems}
            color="bg-gradient-to-br from-emerald-500 to-emerald-600"
            subtitle="Different materials"
          />
          <StatCard
            icon={ShoppingBag}
            label="Total Stock"
            value={stats.totalStock.toFixed(2)}
            color="bg-gradient-to-br from-blue-500 to-blue-600"
            subtitle="Units in inventory"
          />
          <StatCard
            icon={AlertTriangle}
            label="Low Stock"
            value={stats.lowStock}
            color="bg-gradient-to-br from-amber-500 to-amber-600"
            subtitle={stats.lowStock > 0 ? 'Needs attention' : 'All stocked'}
            trend={stats.lowStock > 0 ? 'down' : 'up'}
            trendValue={stats.lowStock > 0 ? `${stats.lowStock} items low` : 'All good'}
          />
          <StatCard
            icon={AlertCircle}
            label="Out of Stock"
            value={stats.outOfStock}
            color="bg-gradient-to-br from-red-500 to-red-600"
            subtitle={stats.outOfStock > 0 ? 'Critical items' : 'All in stock'}
            trend={stats.outOfStock > 0 ? 'down' : 'up'}
            trendValue={stats.outOfStock > 0 ? `${stats.outOfStock} items empty` : 'All in stock'}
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
                placeholder="Search by material name or HSN code..."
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
            <span>Showing {filteredAndSortedInventory.length} of {inventory.length} items</span>
            <span>Last updated: {new Date().toLocaleString()}</span>
          </div>
        </div>

        {/* Content */}
        {loading ? (
          <LoadingSpinner />
        ) : filteredAndSortedInventory.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-16 text-center">
            <div className="h-24 w-24 mx-auto bg-gray-50 rounded-full flex items-center justify-center mb-6">
              <Package className="h-12 w-12 text-gray-300" />
            </div>
            <h3 className="text-xl font-medium text-gray-900 mb-2">No inventory found</h3>
            <p className="text-gray-500">
              {searchTerm || Object.keys(filters).length > 0 
                ? 'No items match your search or filter criteria' 
                : 'No raw materials in inventory yet'}
            </p>
            {(searchTerm || Object.keys(filters).length > 0) && (
              <button
                onClick={clearFilters}
                className="mt-4 px-6 py-2 bg-emerald-500 text-white rounded-xl hover:bg-emerald-600 transition-all duration-200"
              >
                Clear Filters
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

export default RawMaterialInventory;