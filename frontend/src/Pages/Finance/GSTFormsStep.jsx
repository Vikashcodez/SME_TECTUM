// components/steps/GSTFormsStep.jsx
import React, { useState } from 'react';

// Configuration mapping exactly to SQL Tables
const gstStages = [
  {
    name: 'B2B Sales',
    arrays: ['gst_b2b_sales'],
    schemas: {
      gst_b2b_sales: [
        { name: 'customer_id', label: 'Customer', type: 'select' },
        { name: 'invoice_no', label: 'Invoice No', type: 'text' },
        { name: 'invoice_date', label: 'Date', type: 'date' },
        // NO gstin_no here - it doesn't exist in the table
        { name: 'amount', label: 'Amount', type: 'number' },
        { name: 'has_outstanding', label: 'Has Outstanding?', type: 'checkbox' },
        { name: 'outstanding_amount', label: 'Outstanding Amount', type: 'number', dependsOn: 'has_outstanding' },
        { name: 'outstanding_days', label: 'Outstanding Days', type: 'number', dependsOn: 'has_outstanding' },
        { name: 'credit_period_days', label: 'Credit Period Days', type: 'number', dependsOn: 'has_outstanding' },
        { name: 'taxable_value', label: 'Taxable Value', type: 'number' },
        { name: 'gst_tax_rate', label: 'GST Rate %', type: 'number' },
        { name: 'igst', label: 'IGST', type: 'number' },
        { name: 'cgst', label: 'CGST', type: 'number' },
        { name: 'sgst', label: 'SGST', type: 'number' },
        { name: 'cess', label: 'Cess', type: 'number' },
        { name: 'category', label: 'Category', type: 'text' },
        { name: 'product_service', label: 'Product/Service', type: 'text' },
        { name: 'hsn_sac_code', label: 'HSN/SAC Code', type: 'text' },
      ]
    }
  },
  {
    name: 'B2C Inter-State Sales',
    arrays: ['gst_b2c_inter_state_sales'],
    schemas: {
      gst_b2c_inter_state_sales: [
        { name: 'customer_id', label: 'Customer', type: 'select' },
        { name: 'invoice_no', label: 'Invoice No', type: 'text' },
        { name: 'invoice_date', label: 'Date', type: 'date' },
        { name: 'amount', label: 'Amount', type: 'number' },
        { name: 'has_outstanding', label: 'Has Outstanding?', type: 'checkbox' },
        { name: 'outstanding_amount', label: 'Outstanding Amount', type: 'number', dependsOn: 'has_outstanding' },
        { name: 'outstanding_days', label: 'Outstanding Days', type: 'number', dependsOn: 'has_outstanding' },
        { name: 'credit_period_days', label: 'Credit Period Days', type: 'number', dependsOn: 'has_outstanding' },
        { name: 'place_of_supply', label: 'Place of Supply', type: 'text' },
        { name: 'taxable_value', label: 'Taxable Value', type: 'number' },
        { name: 'igst', label: 'IGST', type: 'number' }
      ]
    }
  },
  {
    name: 'B2C Intra-State Sales',
    arrays: ['gst_b2c_intra_state_sales'],
    schemas: {
      gst_b2c_intra_state_sales: [
        { name: 'customer_id', label: 'Customer', type: 'select' },
        { name: 'place_of_supply', label: 'Place of Supply', type: 'text' },
        { name: 'amount', label: 'Amount', type: 'number' },
        { name: 'has_outstanding', label: 'Has Outstanding?', type: 'checkbox' },
        { name: 'outstanding_amount', label: 'Outstanding Amount', type: 'number', dependsOn: 'has_outstanding' },
        { name: 'outstanding_days', label: 'Outstanding Days', type: 'number', dependsOn: 'has_outstanding' },
        { name: 'credit_period_days', label: 'Credit Period Days', type: 'number', dependsOn: 'has_outstanding' },
        { name: 'taxable_value', label: 'Taxable Value', type: 'number' },
        { name: 'cgst', label: 'CGST', type: 'number' },
        { name: 'sgst', label: 'SGST', type: 'number' }
      ]
    }
  },
  {
    name: 'Exports',
    arrays: ['gst_exports'],
    schemas: {
      gst_exports: [
        { name: 'customer_id', label: 'Customer', type: 'select' },
        { name: 'invoice_no', label: 'Invoice No', type: 'text' },
        { name: 'invoice_date', label: 'Date', type: 'date' },
        { name: 'amount', label: 'Amount', type: 'number' },
        { name: 'has_outstanding', label: 'Has Outstanding?', type: 'checkbox' },
        { name: 'outstanding_amount', label: 'Outstanding Amount', type: 'number', dependsOn: 'has_outstanding' },
        { name: 'outstanding_days', label: 'Outstanding Days', type: 'number', dependsOn: 'has_outstanding' },
        { name: 'credit_period_days', label: 'Credit Period Days', type: 'number', dependsOn: 'has_outstanding' },
        { name: 'export_value', label: 'Export Value', type: 'number' },
        { name: 'igst', label: 'IGST', type: 'number' },
        { name: 'port_code', label: 'Port Code', type: 'text' },
        { name: 'shipping_bill', label: 'Shipping Bill', type: 'text' }
      ]
    }
  },
  {
    name: 'Credit/Debit Notes',
    arrays: ['gst_credit_debit_notes'],
    schemas: {
      gst_credit_debit_notes: [
        // gstin_no IS HERE - it exists in this table
        { name: 'gstin_no', label: 'GSTIN', type: 'text' },
        { name: 'note_no', label: 'Note No', type: 'text' },
        { name: 'note_date', label: 'Note Date', type: 'date' },
        { name: 'note_value', label: 'Note Value', type: 'number' }
      ]
    }
  },
  {
    name: 'Advances Received',
    arrays: ['gst_advances_received'],
    schemas: {
      gst_advances_received: [
        { name: 'customer_id', label: 'Customer', type: 'select' },
        { name: 'notes', label: 'Notes', type: 'text' },
        { name: 'gross_advance_received', label: 'Gross Advance', type: 'number' }
      ]
    }
  },
  {
    name: 'HSN Summary',
    arrays: ['gst_hsn_summary'],
    schemas: {
      gst_hsn_summary: [
        { name: 'hsn_code', label: 'HSN Code', type: 'text' },
        { name: 'total_qty', label: 'Total Qty', type: 'number' },
        { name: 'total_taxable_value', label: 'Taxable Value', type: 'number' },
        { name: 'rate', label: 'Rate %', type: 'number' },
        { name: 'igst', label: 'IGST', type: 'number' },
        { name: 'cgst', label: 'CGST', type: 'number' },
        { name: 'sgst', label: 'SGST', type: 'number' }
      ]
    }
  },
  {
    name: 'Nil/Exempt Sales',
    arrays: [],
    objects: ['gst_nil_exempt_sales'],
    schemas: {
      gst_nil_exempt_sales: [
        { name: 'inter_state_sales', label: 'Inter-State Sales', type: 'number' },
        { name: 'intra_state_sales', label: 'Intra-State Sales', type: 'number' }
      ]
    }
  },
  {
    name: 'Documents Issued',
    arrays: [],
    objects: ['gst_documents_issued'],
    schemas: {
      gst_documents_issued: [
        { name: 'total_invoices_issued', label: 'Total Invoices Issued', type: 'number' },
        { name: 'invoices_cancelled', label: 'Invoices Cancelled', type: 'number' }
      ]
    }
  }
];

const GSTFormsStep = ({ formData, setFormData, customers = [], loadingCustomers = false }) => {
  const [activeStage, setActiveStage] = useState(0);
  const stage = gstStages[activeStage];

  // Customer options for dropdown - showing customer details
  const customerOptions = customers.map(c => ({
    value: String(c.customer_id),
    label: `${c.first_name} ${c.last_name}${c.company_name ? ` (${c.company_name})` : ''} - ${c.email || c.phone || ''}`
  }));

  const handleAddRow = (arrayName, schema) => {
    const emptyObj = schema.reduce((acc, field) => {
      if (field.name === 'has_outstanding') {
        acc[field.name] = false;
      } else if (field.type === 'number') {
        acc[field.name] = '';
      } else {
        acc[field.name] = '';
      }
      return acc;
    }, {});
    setFormData(prev => ({
      ...prev,
      [arrayName]: [...prev[arrayName], emptyObj]
    }));
  };

  const handleArrayChange = (arrayName, index, e) => {
    const { name, value, type, checked } = e.target;
    const updatedArray = [...formData[arrayName]];
    
    if (type === 'checkbox') {
      updatedArray[index] = { ...updatedArray[index], [name]: checked };
      if (name === 'has_outstanding' && !checked) {
        updatedArray[index].outstanding_amount = '';
        updatedArray[index].outstanding_days = '';
        updatedArray[index].credit_period_days = '';
      }
    } else {
      updatedArray[index] = { ...updatedArray[index], [name]: value };
    }
    
    setFormData(prev => ({ ...prev, [arrayName]: updatedArray }));
  };

  const handleObjectChange = (objectName, e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [objectName]: { ...prev[objectName], [name]: value }
    }));
  };

  const renderField = (field, item, arrayName, index) => {
    // Customer dropdown
    if (field.type === 'select' && field.name === 'customer_id') {
      return (
        <div key={field.name}>
          <label className="block text-xs text-slate-500 mb-0.5">{field.label}</label>
          <select
            name={field.name}
            value={item[field.name] || ''}
            onChange={(e) => handleArrayChange(arrayName, index, e)}
            className="w-full border border-slate-200 rounded px-2 py-1.5 text-sm focus:ring-1 focus:ring-teal-500 outline-none"
            disabled={loadingCustomers}
          >
            <option value="">Select Customer</option>
            {customerOptions.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>
      );
    }

    // Checkbox for outstanding
    if (field.type === 'checkbox' && field.name === 'has_outstanding') {
      return (
        <div key={field.name} className="flex items-center gap-2 mt-4">
          <input
            type="checkbox"
            name={field.name}
            checked={item[field.name] || false}
            onChange={(e) => handleArrayChange(arrayName, index, e)}
            className="w-4 h-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
          />
          <label className="text-xs font-medium text-slate-700">{field.label}</label>
        </div>
      );
    }

    // Outstanding fields - only show if has_outstanding is true
    if (field.dependsOn === 'has_outstanding') {
      const hasOutstanding = item.has_outstanding || false;
      if (!hasOutstanding) {
        return (
          <div key={field.name} className="opacity-50 pointer-events-none">
            <label className="block text-xs text-slate-400 mb-0.5">{field.label}</label>
            <input
              type={field.type}
              name={field.name}
              value=""
              disabled
              className="w-full border border-slate-200 rounded px-2 py-1.5 text-sm bg-slate-50"
              placeholder="Disabled"
            />
            <p className="text-[10px] text-slate-400 mt-0.5">Enable "Has Outstanding" to edit</p>
          </div>
        );
      }
      return (
        <div key={field.name}>
          <label className="block text-xs text-slate-500 mb-0.5">{field.label}</label>
          <input
            type={field.type}
            name={field.name}
            value={item[field.name] || ''}
            onChange={(e) => handleArrayChange(arrayName, index, e)}
            className="w-full border border-slate-200 rounded px-2 py-1.5 text-sm focus:ring-1 focus:ring-teal-500 outline-none"
            placeholder={`Enter ${field.label.toLowerCase()}`}
          />
        </div>
      );
    }

    // Regular fields
    return (
      <div key={field.name}>
        <label className="block text-xs text-slate-500 mb-0.5">{field.label}</label>
        <input
          type={field.type}
          name={field.name}
          value={item[field.name] || ''}
          onChange={(e) => handleArrayChange(arrayName, index, e)}
          className="w-full border border-slate-200 rounded px-2 py-1.5 text-sm focus:ring-1 focus:ring-teal-500 outline-none"
          placeholder={`Enter ${field.label.toLowerCase()}`}
        />
      </div>
    );
  };

  const renderObjectFields = (objectName, objectData) => {
    const schema = stage.schemas[objectName] || [];
    return schema.map(field => {
      // Customer dropdown for advances_received
      if (field.type === 'select' && field.name === 'customer_id') {
        return (
          <div key={field.name}>
            <label className="block text-xs text-slate-500 mb-0.5">{field.label}</label>
            <select
              name={field.name}
              value={objectData[field.name] || ''}
              onChange={(e) => handleObjectChange(objectName, e)}
              className="w-full border border-slate-200 rounded px-2 py-1.5 text-sm focus:ring-1 focus:ring-teal-500 outline-none"
              disabled={loadingCustomers}
            >
              <option value="">Select Customer</option>
              {customerOptions.map(opt => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>
        );
      }
      
      return (
        <div key={field.name}>
          <label className="block text-xs text-slate-500 mb-0.5">{field.label}</label>
          <input
            type={field.type}
            name={field.name}
            value={objectData[field.name] || ''}
            onChange={(e) => handleObjectChange(objectName, e)}
            className="w-full border border-slate-200 rounded px-2 py-1.5 text-sm focus:ring-1 focus:ring-teal-500 outline-none"
            placeholder={`Enter ${field.label.toLowerCase()}`}
          />
        </div>
      );
    });
  };

  return (
    <div className="flex gap-6 min-h-[500px]">
      {/* Sidebar */}
      <div className="w-56 flex-shrink-0 border-r border-slate-200 pr-4">
        <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4">GST Sections</h4>
        <div className="space-y-1">
          {gstStages.map((s, idx) => (
            <button key={s.name} onClick={() => setActiveStage(idx)}
              className={`w-full text-left p-2.5 rounded-lg transition-colors ${idx === activeStage ? 'bg-teal-50 border border-teal-200' : 'hover:bg-slate-50 border border-transparent'}`}
            >
              <div className="flex items-center gap-2">
                <span className={`w-5 h-5 rounded-full text-xs flex items-center justify-center font-bold ${idx === activeStage ? 'bg-teal-600 text-white' : 'bg-slate-200 text-slate-600'}`}>
                  {idx + 1}
                </span>
                <span className={`font-medium text-sm ${idx === activeStage ? 'text-teal-700' : 'text-slate-700'}`}>
                  {s.name}
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Content Area */}
      <div className="flex-1 space-y-6 overflow-y-auto pr-2">
        
        {/* Render Array Forms */}
        {stage.arrays && stage.arrays.map(arrayName => {
          const schema = stage.schemas[arrayName];
          return (
            <div key={arrayName} className="bg-slate-50 border border-slate-200 rounded-xl p-4">
              <div className="flex justify-between items-center mb-3">
                <h4 className="font-semibold text-slate-800 text-sm capitalize">
                  {arrayName.replace(/gst_/g, '').replace(/_/g, ' ')}
                </h4>
                <button 
                  onClick={() => handleAddRow(arrayName, schema)} 
                  className="text-xs bg-teal-600 text-white px-3 py-1 rounded-md hover:bg-teal-700 flex items-center gap-1"
                >
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                  Add Row
                </button>
              </div>
              
              {formData[arrayName].length === 0 && (
                <p className="text-xs text-slate-500 italic py-4 text-center border border-dashed border-slate-300 rounded-lg bg-white">
                  No records found. Click "Add Row" to create one.
                </p>
              )}

              <div className="space-y-3">
                {formData[arrayName].map((item, index) => {
                  const visibleFields = schema.filter(field => {
                    if (field.dependsOn === 'has_outstanding') {
                      return true;
                    }
                    return true;
                  });

                  return (
                    <div key={index} className="bg-white border border-slate-200 p-3 rounded-lg shadow-sm">
                      <div className={`grid gap-3 ${
                        visibleFields.length > 8 ? 'grid-cols-4' : 
                        visibleFields.length > 5 ? 'grid-cols-3' : 'grid-cols-3'
                      }`}>
                        {visibleFields.map(field => renderField(field, item, arrayName, index))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}

        {/* Render Object Forms (Single Entry Forms) */}
        {stage.objects && stage.objects.map(objectName => {
          const objectData = formData[objectName] || {};
          return (
            <div key={objectName} className="bg-slate-50 border border-slate-200 rounded-xl p-4">
              <h4 className="font-semibold text-slate-800 text-sm mb-3 capitalize">
                {objectName.replace(/gst_/g, '').replace(/_/g, ' ')}
              </h4>
              <div className="bg-white border border-slate-200 p-4 rounded-lg">
                <div className="grid grid-cols-2 gap-4">
                  {renderObjectFields(objectName, objectData)}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default GSTFormsStep;