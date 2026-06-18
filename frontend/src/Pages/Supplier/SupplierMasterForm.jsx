import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import Layout from '../../components/layout/Layout';
import { useAuth } from '../../context/AuthContext';

const BaseUrl = 'http://localhost:5000/api';

// --- Professional SVG Icons ---
const IconArrowLeft = () => (
  <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
  </svg>
);

const IconBuilding = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
  </svg>
);

const IconCheck = () => (
  <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
  </svg>
);

const IconPlus = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
  </svg>
);

const IconTrash = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
  </svg>
);

// --- Reusable Input Class ---
const inputClass = "w-full px-4 py-2.5 border border-gray-300 rounded-xl bg-white text-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-teal-500 focus:border-teal-500 transition-all shadow-sm";
const labelClass = "text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5 block";

export function MasterPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const companyId = user?.company_id ?? 1;
  
  const [form, setForm] = useState({ 
    company_id: companyId, 
    supplier_name: "", 
    gstin: "", 
    pan: "",
    contact_person: "", 
    phone: "", 
    email: "", 
    address: "", 
    city: "", 
    state: "", 
    country: "India",
    password: "",
    confirmPassword: ""
  });

  const [rawMaterials, setRawMaterials] = useState([
    { raw_material_name: "", hsn_code: "" }
  ]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Handle raw material field changes
  const handleRawMaterialChange = (index, field, value) => {
    const updated = [...rawMaterials];
    updated[index][field] = value;
    setRawMaterials(updated);
  };

  // Add new raw material row
  const addRawMaterial = () => {
    setRawMaterials([...rawMaterials, { raw_material_name: "", hsn_code: "" }]);
  };

  // Remove raw material row
  const removeRawMaterial = (index) => {
    if (rawMaterials.length === 1) {
      setRawMaterials([{ raw_material_name: "", hsn_code: "" }]);
    } else {
      const updated = rawMaterials.filter((_, i) => i !== index);
      setRawMaterials(updated);
    }
  };

  // Validate form
  const validateForm = () => {
    if (!form.supplier_name.trim()) {
      setError("Supplier name is required");
      return false;
    }
    if (!form.password) {
      setError("Password is required");
      return false;
    }
    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match");
      return false;
    }
    if (form.password.length < 6) {
      setError("Password must be at least 6 characters");
      return false;
    }
    if (form.email && !/\S+@\S+\.\S+/.test(form.email)) {
      setError("Please enter a valid email address");
      return false;
    }
    if (form.gstin && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(form.gstin)) {
      setError("Please enter a valid GSTIN (15 characters)");
      return false;
    }
    if (form.pan && !/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(form.pan)) {
      setError("Please enter a valid PAN (10 characters)");
      return false;
    }
    return true;
  };

  const handleSave = async () => {
    setError("");
    
    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      // Filter out empty raw materials
      const filteredRawMaterials = rawMaterials.filter(
        item => item.raw_material_name && item.raw_material_name.trim() !== ""
      );

      const payload = { 
        ...form, 
        company_id: companyId,
        raw_materials: filteredRawMaterials
      };

      // Remove confirmPassword from payload
      delete payload.confirmPassword;

      const res = await axios.post(`${BaseUrl}/supplier-master`, payload);
      
      if (res?.data?.success) {
        // Reset form
        setForm({ 
          company_id: companyId, 
          supplier_name: "", 
          gstin: "", 
          pan: "",
          contact_person: "", 
          phone: "", 
          email: "", 
          address: "", 
          city: "", 
          state: "", 
          country: "India",
          password: "",
          confirmPassword: ""
        });
        setRawMaterials([{ raw_material_name: "", hsn_code: "" }]);
        
        // Navigate with success message
        navigate("/hub", { 
          state: { 
            message: "Supplier created successfully!" 
          } 
        });
      }
    } catch (err) {
      console.error('Save failed', err);
      if (err.response?.data?.message) {
        setError(err.response.data.message);
      } else {
        setError("Failed to create supplier. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout title="Supplier Master">
      <div className="bg-gray-50/50 max-w-screen-xl mx-auto">
      
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-gray-200 mb-8">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate("/hub")} 
            className="flex items-center text-sm font-semibold text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 px-4 py-2.5 rounded-xl transition-colors shadow-sm"
          >
            <IconArrowLeft /> Back
          </button>
          <div>
            <div className="text-xl font-bold text-gray-900 tracking-tight">Supplier Master</div>
            <div className="text-sm text-gray-500 mt-0.5">Add and manage supplier profiles</div>
          </div>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl flex items-center">
          <span className="font-medium">Error:</span>
          <span className="ml-2">{error}</span>
        </div>
      )}

      {/* Form Section */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6 md:p-8 mb-6 shadow-sm">
        <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-100">
          <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
            <IconBuilding />
          </div>
          <span className="font-bold text-gray-900">Supplier Information</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5">
          <div className="md:col-span-2">
            <label className={labelClass}>Supplier Name <span className="text-red-500">*</span></label>
            <input 
              type="text" 
              placeholder="Enter official supplier name" 
              value={form.supplier_name} 
              onChange={(e) => setForm({ ...form, supplier_name: e.target.value })} 
              className={inputClass} 
              required
            />
          </div>
          
          <div>
            <label className={labelClass}>GSTIN</label>
            <input 
              type="text" 
              placeholder="22AAAAA0000A1Z5" 
              value={form.gstin} 
              onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })} 
              className={inputClass}
              maxLength="15"
            />
          </div>
          
          <div>
            <label className={labelClass}>PAN</label>
            <input 
              type="text" 
              placeholder="AAAAA0000A" 
              value={form.pan} 
              onChange={(e) => setForm({ ...form, pan: e.target.value.toUpperCase() })} 
              className={inputClass}
              maxLength="10"
            />
          </div>
          
          <div>
            <label className={labelClass}>Contact Person</label>
            <input 
              type="text" 
              placeholder="Primary contact name" 
              value={form.contact_person} 
              onChange={(e) => setForm({ ...form, contact_person: e.target.value })} 
              className={inputClass} 
            />
          </div>
          
          <div>
            <label className={labelClass}>Phone</label>
            <input 
              type="tel" 
              placeholder="+91 98765 43210" 
              value={form.phone} 
              onChange={(e) => setForm({ ...form, phone: e.target.value })} 
              className={inputClass} 
            />
          </div>
          
          <div>
            <label className={labelClass}>Email</label>
            <input 
              type="email" 
              placeholder="contact@supplier.com" 
              value={form.email} 
              onChange={(e) => setForm({ ...form, email: e.target.value })} 
              className={inputClass} 
            />
          </div>
          
          <div className="md:col-span-2">
            <label className={labelClass}>Address</label>
            <input 
              type="text" 
              placeholder="Street address, landmark" 
              value={form.address} 
              onChange={(e) => setForm({ ...form, address: e.target.value })} 
              className={inputClass} 
            />
          </div>
          
          <div>
            <label className={labelClass}>City</label>
            <input 
              type="text" 
              placeholder="City" 
              value={form.city} 
              onChange={(e) => setForm({ ...form, city: e.target.value })} 
              className={inputClass} 
            />
          </div>
          
          <div>
            <label className={labelClass}>State</label>
            <input 
              type="text" 
              placeholder="State" 
              value={form.state} 
              onChange={(e) => setForm({ ...form, state: e.target.value })} 
              className={inputClass} 
            />
          </div>
          
          <div>
            <label className={labelClass}>Country</label>
            <input 
              type="text" 
              value={form.country} 
              onChange={(e) => setForm({ ...form, country: e.target.value })} 
              className={inputClass} 
            />
          </div>
        </div>

        {/* Password Section */}
        <div className="mt-6 pt-6 border-t border-gray-100">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-2 h-2 rounded-full bg-teal-500"></div>
            <span className="font-semibold text-gray-900">Login Credentials</span>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5">
            <div>
              <label className={labelClass}>Password <span className="text-red-500">*</span></label>
              <input 
                type="password" 
                placeholder="Enter password (min 6 characters)" 
                value={form.password} 
                onChange={(e) => setForm({ ...form, password: e.target.value })} 
                className={inputClass}
                required
                minLength="6"
              />
            </div>
            
            <div>
              <label className={labelClass}>Confirm Password <span className="text-red-500">*</span></label>
              <input 
                type="password" 
                placeholder="Confirm password" 
                value={form.confirmPassword} 
                onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} 
                className={inputClass}
                required
              />
            </div>
          </div>
        </div>

        {/* Raw Materials Section */}
        <div className="mt-6 pt-6 border-t border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 rounded-full bg-teal-500"></div>
              <span className="font-semibold text-gray-900">Raw Materials</span>
              <span className="text-xs text-gray-400 font-medium">(Optional)</span>
            </div>
            <button 
              onClick={addRawMaterial}
              className="flex items-center gap-1.5 text-sm font-medium text-teal-600 hover:text-teal-700 bg-teal-50 hover:bg-teal-100 px-3 py-1.5 rounded-lg transition-colors"
            >
              <IconPlus /> Add Material
            </button>
          </div>

          {rawMaterials.map((material, index) => (
            <div key={index} className="grid grid-cols-1 md:grid-cols-12 gap-3 mb-3 bg-gray-50 p-4 rounded-xl">
              <div className="md:col-span-7">
                <input 
                  type="text" 
                  placeholder="Raw material name" 
                  value={material.raw_material_name} 
                  onChange={(e) => handleRawMaterialChange(index, 'raw_material_name', e.target.value)} 
                  className={`${inputClass} bg-white`}
                />
              </div>
              <div className="md:col-span-4">
                <input 
                  type="text" 
                  placeholder="HSN Code (optional)" 
                  value={material.hsn_code} 
                  onChange={(e) => handleRawMaterialChange(index, 'hsn_code', e.target.value)} 
                  className={`${inputClass} bg-white`}
                />
              </div>
              <div className="md:col-span-1 flex items-center">
                <button 
                  onClick={() => removeRawMaterial(index)}
                  className="w-full md:w-auto p-2.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
                  title="Remove material"
                >
                  <IconTrash />
                </button>
              </div>
            </div>
          ))}

          {rawMaterials.length === 0 && (
            <div className="text-center py-6 text-gray-400 text-sm">
              No raw materials added. Click "Add Material" to add.
            </div>
          )}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col md:flex-row items-center justify-end gap-4 mb-8">
        <button 
          onClick={() => navigate("/hub")} 
          className="w-full md:w-auto text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 px-7 py-2.5 rounded-xl text-sm font-semibold transition-colors shadow-sm"
          disabled={loading}
        >
          Cancel
        </button>
        <button 
          onClick={handleSave} 
          disabled={loading}
          className={`w-full md:w-auto bg-teal-600 text-white hover:bg-teal-700 px-8 py-2.5 rounded-xl text-sm font-semibold transition-colors shadow-sm flex items-center justify-center ${
            loading ? 'opacity-70 cursor-not-allowed' : ''
          }`}
        >
          {loading ? (
            <>
              <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Saving...
            </>
          ) : (
            <>
              <IconCheck /> Save Supplier
            </>
          )}
        </button>
      </div>
      </div>
    </Layout>
  );
}

export default MasterPage;