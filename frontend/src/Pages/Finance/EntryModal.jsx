// components/EntryModal.jsx
import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../components/layout/Layout';
import FinancialDataStep from './FinancialDataStep';
import GSTFormsStep from './GSTFormsStep';
import ReviewStep from './ReviewStep';
import { AuthContext } from '../../context/AuthContext';

const apiUrl = `${import.meta.env.VITE_API_URL}/financials`;
const customersApiUrl = `${import.meta.env.VITE_API_URL}/customers`;

// Initial state strictly matching DB columns
const initialState = {
  // Core Identification
  company_id: '',
  fiscal_year: '',
  month: '',
  status: 'Draft',

  // Revenue & Expenses
  revenue: '', expenses: '', b2b_sales: '', b2c_sales: '', cash_balance: '',

  // GST Totals
  total_gst_liability: '', input_tax_credit: '', monthly_gst_tax_paid: '',

  // Receivables Ageing
  recv_not_due: '', recv_less_30: '', recv_30_60: '', recv_60_90: '', recv_90_180: '', recv_above_180: '',

  // Payables Ageing
  pay_not_due: '', pay_less_30: '', pay_30_60: '', pay_60_90: '', pay_90_180: '', pay_above_180: '',

  // Working Capital
  current_assets: '', current_liabilities: '', total_debt: '', wc_utilization_used: '', 
  working_capital_limit: '', short_term_debt: '', equity: '', interest_expense: '',

  // Loan Details
  existing_loan_amount: '', loan_type: '', emi_amount: '', interest_rate: '',
  loan_tenure_months: '', emi_start_date: '', loan_security_collateral: '', 
  overdue_amount: '', credit_score: '', bank_nbfc_name: '', 
  emi_delays_last_12_months: '', loan_restructuring_history: '',

  // Cash Flow
  rec_from_receivables: '', paid_for_payables: '', paid_to_employees: '', other_overheads: '',
  income_tax_paid: '', purchase_of_ppe: '', sale_of_ppe: '', share_capital_issued: '',
  bank_loan_repaid: '', debentures_redeemed: '', dividends_paid: '', 
  cash_at_beginning: '', cash_at_end: '', avg_monthly_inflows: '', avg_monthly_outflows: '',
  months_with_cash_shortage: '',
  
  created_by: '',

  // GST Arrays (Child Tables)
  gst_b2b_sales: [],
  gst_b2c_inter_state_sales: [],
  gst_b2c_intra_state_sales: [],
  gst_exports: [],
  gst_nil_exempt_sales: { inter_state_sales: '', intra_state_sales: '' },
  gst_credit_debit_notes: [],
  gst_advances_received: [],
  gst_hsn_summary: [],
  gst_documents_issued: { total_invoices_issued: '', invoices_cancelled: '' }
};

const EntryModal = ({ isOpen = true, onClose, pageMode = false }) => {
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  console.log('Authenticated user:', user.company_id);
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState(initialState);
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [customers, setCustomers] = useState([]);
  const [loadingCustomers, setLoadingCustomers] = useState(false);
  
  const steps = ['Financial Data', 'GST Forms', 'Review & Save'];

  // Set company_id and created_by from auth
  useEffect(() => {
    const companyId = user?.company_id || user?.companyId || '';
    const userId = user?.id || user?.user_id || '';
    setFormData(prev => ({
      ...prev,
      company_id: String(companyId),
      created_by: String(userId)
    }));
  }, [user]);

  // Fetch customers for dropdown
  useEffect(() => {
    const fetchCustomers = async () => {
      setLoadingCustomers(true);
      try {
        const response = await fetch(customersApiUrl);
        const data = await response.json();
        if (data.success) {
          setCustomers(data.data || []);
        }
      } catch (error) {
        console.error('Error fetching customers:', error);
      } finally {
        setLoadingCustomers(false);
      }
    };
    fetchCustomers();
  }, []);

  const handleClose = () => {
    if (onClose) return onClose();
    if (pageMode) return navigate(-1);
  };

  if (!pageMode && !isOpen) return null;

  const nextStep = () => setCurrentStep(prev => Math.min(prev + 1, 3));
  const prevStep = () => setCurrentStep(prev => Math.max(prev - 1, 1));

  // Helper function to clean GST items - conditionally include outstanding fields
  const cleanGSTItem = (item, fields) => {
    const cleaned = {};
    
    // Include all fields that have values
    for (const field of fields) {
      if (field === 'outstanding_amount' || field === 'outstanding_days' || field === 'credit_period_days') {
        // Only include outstanding fields if they have values
        if (item[field] !== undefined && item[field] !== null && item[field] !== '') {
          cleaned[field] = Number(item[field]) || 0;
        } else {
          // Don't include empty outstanding fields - they'll default to 0 in DB
          cleaned[field] = Number(item[field]) || 0;
        }
      } else if (field === 'customer_id') {
        cleaned[field] = Number(item[field]) || null;
      } else if (field === 'gst_tax_rate' || field === 'rate') {
        cleaned[field] = item[field] ? Number(item[field]) : null;
      } else if (field === 'amount' || field === 'taxable_value' || field === 'export_value' || 
                 field === 'gross_advance_received' || field === 'note_value') {
        cleaned[field] = Number(item[field]) || 0;
      } else if (field === 'total_qty' || field === 'total_taxable_value') {
        cleaned[field] = Number(item[field]) || 0;
      } else if (field === 'igst' || field === 'cgst' || field === 'sgst' || field === 'cess') {
        cleaned[field] = Number(item[field]) || 0;
      } else {
        // Text fields
        cleaned[field] = item[field] || null;
      }
    }
    
    return cleaned;
  };

  const handleSave = async () => {
    setLoading(true);
    setSubmitError('');

    try {
      // Validate required fields
      if (!formData.fiscal_year || !formData.month) {
        throw new Error('Please select Fiscal Year and Month');
      }

      // Prepare data - convert empty strings to null for numbers
      const submitData = {
        ...formData,
        company_id: Number(formData.company_id),
        created_by: formData.created_by ? Number(formData.created_by) : null,
        // Convert all number fields
        revenue: Number(formData.revenue) || 0,
        expenses: Number(formData.expenses) || 0,
        b2b_sales: Number(formData.b2b_sales) || 0,
        b2c_sales: Number(formData.b2c_sales) || 0,
        cash_balance: Number(formData.cash_balance) || 0,
        total_gst_liability: Number(formData.total_gst_liability) || 0,
        input_tax_credit: Number(formData.input_tax_credit) || 0,
        monthly_gst_tax_paid: Number(formData.monthly_gst_tax_paid) || 0,
        recv_not_due: Number(formData.recv_not_due) || 0,
        recv_less_30: Number(formData.recv_less_30) || 0,
        recv_30_60: Number(formData.recv_30_60) || 0,
        recv_60_90: Number(formData.recv_60_90) || 0,
        recv_90_180: Number(formData.recv_90_180) || 0,
        recv_above_180: Number(formData.recv_above_180) || 0,
        pay_not_due: Number(formData.pay_not_due) || 0,
        pay_less_30: Number(formData.pay_less_30) || 0,
        pay_30_60: Number(formData.pay_30_60) || 0,
        pay_60_90: Number(formData.pay_60_90) || 0,
        pay_90_180: Number(formData.pay_90_180) || 0,
        pay_above_180: Number(formData.pay_above_180) || 0,
        current_assets: Number(formData.current_assets) || 0,
        current_liabilities: Number(formData.current_liabilities) || 0,
        total_debt: Number(formData.total_debt) || 0,
        wc_utilization_used: Number(formData.wc_utilization_used) || 0,
        working_capital_limit: Number(formData.working_capital_limit) || 0,
        short_term_debt: Number(formData.short_term_debt) || 0,
        equity: Number(formData.equity) || 0,
        interest_expense: Number(formData.interest_expense) || 0,
        existing_loan_amount: Number(formData.existing_loan_amount) || 0,
        emi_amount: Number(formData.emi_amount) || 0,
        interest_rate: Number(formData.interest_rate) || 0,
        loan_tenure_months: formData.loan_tenure_months ? Number(formData.loan_tenure_months) : null,
        overdue_amount: Number(formData.overdue_amount) || 0,
        credit_score: formData.credit_score ? Number(formData.credit_score) : null,
        emi_delays_last_12_months: Number(formData.emi_delays_last_12_months) || 0,
        rec_from_receivables: Number(formData.rec_from_receivables) || 0,
        paid_for_payables: Number(formData.paid_for_payables) || 0,
        paid_to_employees: Number(formData.paid_to_employees) || 0,
        other_overheads: Number(formData.other_overheads) || 0,
        income_tax_paid: Number(formData.income_tax_paid) || 0,
        purchase_of_ppe: Number(formData.purchase_of_ppe) || 0,
        sale_of_ppe: Number(formData.sale_of_ppe) || 0,
        share_capital_issued: Number(formData.share_capital_issued) || 0,
        bank_loan_repaid: Number(formData.bank_loan_repaid) || 0,
        debentures_redeemed: Number(formData.debentures_redeemed) || 0,
        dividends_paid: Number(formData.dividends_paid) || 0,
        cash_at_beginning: Number(formData.cash_at_beginning) || 0,
        cash_at_end: Number(formData.cash_at_end) || 0,
        avg_monthly_inflows: Number(formData.avg_monthly_inflows) || 0,
        avg_monthly_outflows: Number(formData.avg_monthly_outflows) || 0,
      };

      // Clean GST B2B Sales - conditional outstanding fields
      if (submitData.gst_b2b_sales) {
        submitData.gst_b2b_sales = submitData.gst_b2b_sales.map(item => {
          const cleaned = {
            customer_id: Number(item.customer_id) || null,
            invoice_no: item.invoice_no || null,
            invoice_date: item.invoice_date || null,
            gstin_no: item.gstin_no || null,
            amount: Number(item.amount) || 0,
            taxable_value: Number(item.taxable_value) || 0,
            igst: Number(item.igst) || 0,
            cgst: Number(item.cgst) || 0,
            sgst: Number(item.sgst) || 0,
            cess: Number(item.cess) || 0,
            gst_tax_rate: item.gst_tax_rate ? Number(item.gst_tax_rate) : null,
            category: item.category || null,
            product_service: item.product_service || null,
            hsn_sac_code: item.hsn_sac_code || null
          };

          // Only include outstanding fields if they have values
          if (item.outstanding_amount !== undefined && item.outstanding_amount !== null && item.outstanding_amount !== '') {
            cleaned.outstanding_amount = Number(item.outstanding_amount);
          }
          if (item.outstanding_days !== undefined && item.outstanding_days !== null && item.outstanding_days !== '') {
            cleaned.outstanding_days = Number(item.outstanding_days);
          }
          if (item.credit_period_days !== undefined && item.credit_period_days !== null && item.credit_period_days !== '') {
            cleaned.credit_period_days = Number(item.credit_period_days);
          }

          return cleaned;
        });
      }

      // Clean GST B2C Inter State Sales - conditional outstanding fields
      if (submitData.gst_b2c_inter_state_sales) {
        submitData.gst_b2c_inter_state_sales = submitData.gst_b2c_inter_state_sales.map(item => {
          const cleaned = {
            customer_id: Number(item.customer_id) || null,
            invoice_no: item.invoice_no || null,
            invoice_date: item.invoice_date || null,
            amount: Number(item.amount) || 0,
            place_of_supply: item.place_of_supply || null,
            taxable_value: Number(item.taxable_value) || 0,
            igst: Number(item.igst) || 0
          };

          // Only include outstanding fields if they have values
          if (item.outstanding_amount !== undefined && item.outstanding_amount !== null && item.outstanding_amount !== '') {
            cleaned.outstanding_amount = Number(item.outstanding_amount);
          }
          if (item.outstanding_days !== undefined && item.outstanding_days !== null && item.outstanding_days !== '') {
            cleaned.outstanding_days = Number(item.outstanding_days);
          }
          if (item.credit_period_days !== undefined && item.credit_period_days !== null && item.credit_period_days !== '') {
            cleaned.credit_period_days = Number(item.credit_period_days);
          }

          return cleaned;
        });
      }

      // Clean GST B2C Intra State Sales - conditional outstanding fields
      if (submitData.gst_b2c_intra_state_sales) {
        submitData.gst_b2c_intra_state_sales = submitData.gst_b2c_intra_state_sales.map(item => {
          const cleaned = {
            customer_id: Number(item.customer_id) || null,
            place_of_supply: item.place_of_supply || null,
            amount: Number(item.amount) || 0,
            taxable_value: Number(item.taxable_value) || 0,
            cgst: Number(item.cgst) || 0,
            sgst: Number(item.sgst) || 0
          };

          // Only include outstanding fields if they have values
          if (item.outstanding_amount !== undefined && item.outstanding_amount !== null && item.outstanding_amount !== '') {
            cleaned.outstanding_amount = Number(item.outstanding_amount);
          }
          if (item.outstanding_days !== undefined && item.outstanding_days !== null && item.outstanding_days !== '') {
            cleaned.outstanding_days = Number(item.outstanding_days);
          }
          if (item.credit_period_days !== undefined && item.credit_period_days !== null && item.credit_period_days !== '') {
            cleaned.credit_period_days = Number(item.credit_period_days);
          }

          return cleaned;
        });
      }

      // Clean GST Exports - conditional outstanding fields
      if (submitData.gst_exports) {
        submitData.gst_exports = submitData.gst_exports.map(item => {
          const cleaned = {
            customer_id: Number(item.customer_id) || null,
            invoice_no: item.invoice_no || null,
            invoice_date: item.invoice_date || null,
            amount: Number(item.amount) || 0,
            export_value: Number(item.export_value) || 0,
            igst: Number(item.igst) || 0,
            port_code: item.port_code || null,
            shipping_bill: item.shipping_bill || null
          };

          // Only include outstanding fields if they have values
          if (item.outstanding_amount !== undefined && item.outstanding_amount !== null && item.outstanding_amount !== '') {
            cleaned.outstanding_amount = Number(item.outstanding_amount);
          }
          if (item.outstanding_days !== undefined && item.outstanding_days !== null && item.outstanding_days !== '') {
            cleaned.outstanding_days = Number(item.outstanding_days);
          }
          if (item.credit_period_days !== undefined && item.credit_period_days !== null && item.credit_period_days !== '') {
            cleaned.credit_period_days = Number(item.credit_period_days);
          }

          return cleaned;
        });
      }

      // Clean GST Advances Received - conditional fields
      if (submitData.gst_advances_received) {
        submitData.gst_advances_received = submitData.gst_advances_received.map(item => ({
          customer_id: Number(item.customer_id) || null,
          notes: item.notes || null,
          gross_advance_received: Number(item.gross_advance_received) || 0
        }));
      }

      // Clean GST Credit Debit Notes
      if (submitData.gst_credit_debit_notes) {
        submitData.gst_credit_debit_notes = submitData.gst_credit_debit_notes.map(item => ({
          gstin_no: item.gstin_no || null,
          note_no: item.note_no || null,
          note_date: item.note_date || null,
          note_value: Number(item.note_value) || 0
        }));
      }

      // Clean GST HSN Summary
      if (submitData.gst_hsn_summary) {
        submitData.gst_hsn_summary = submitData.gst_hsn_summary.map(item => ({
          hsn_code: item.hsn_code || null,
          total_qty: Number(item.total_qty) || 0,
          total_taxable_value: Number(item.total_taxable_value) || 0,
          rate: item.rate ? Number(item.rate) : null,
          igst: Number(item.igst) || 0,
          cgst: Number(item.cgst) || 0,
          sgst: Number(item.sgst) || 0
        }));
      }

      // Clean GST Nil Exempt Sales
      if (submitData.gst_nil_exempt_sales) {
        submitData.gst_nil_exempt_sales = {
          inter_state_sales: Number(submitData.gst_nil_exempt_sales.inter_state_sales) || 0,
          intra_state_sales: Number(submitData.gst_nil_exempt_sales.intra_state_sales) || 0
        };
      }

      // Clean GST Documents Issued
      if (submitData.gst_documents_issued) {
        submitData.gst_documents_issued = {
          total_invoices_issued: Number(submitData.gst_documents_issued.total_invoices_issued) || 0,
          invoices_cancelled: Number(submitData.gst_documents_issued.invoices_cancelled) || 0
        };
      }

      console.log('Submitting data:', JSON.stringify(submitData, null, 2));

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(submitData)
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || result.error || 'Unable to save financial entry');
      }

      alert('Financial entry saved successfully!');
      setFormData(initialState);
      setCurrentStep(1);
      if (onClose) onClose();
      if (pageMode) navigate(-1);
    } catch (error) {
      setSubmitError(error.message || 'Unable to save financial entry');
      console.error('Save error:', error);
    } finally {
      setLoading(false);
    }
  };

  const renderStep = () => {
    switch(currentStep) {
      case 1: return <FinancialDataStep formData={formData} setFormData={setFormData} customers={customers} loadingCustomers={loadingCustomers} />;
      case 2: return <GSTFormsStep formData={formData} setFormData={setFormData} customers={customers} loadingCustomers={loadingCustomers} />;
      case 3: return <ReviewStep formData={formData} />;
      default: return null;
    }
  };

  const content = (
    <div className={pageMode ? 'min-h-screen bg-slate-50 p-6 lg:p-8' : 'fixed inset-0 z-50 flex items-start justify-center pt-10'}>
      {!pageMode && <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={handleClose}></div>}
      <div className={pageMode ? 'relative mx-auto bg-white rounded-2xl w-full max-w-6xl min-h-[calc(100vh-4rem)] overflow-hidden shadow-xl border border-slate-200 flex flex-col animate-slideUp' : 'relative bg-white rounded-2xl w-full max-w-5xl max-h-[90vh] overflow-hidden shadow-2xl flex flex-col animate-slideUp'}>
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-200 bg-gradient-to-r from-teal-500 to-emerald-600">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display font-bold text-xl text-white">Add Financial Entry</h3>
              <p className="text-sm text-teal-100 mt-1">Step {currentStep} of 3</p>
            </div>
            <button
              onClick={handleClose}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-white/15 hover:bg-white/25 border border-white/30 text-white text-sm font-semibold transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Back
            </button>
          </div>
          <div className="mt-5 rounded-xl border border-white/20 bg-white/10 px-4 py-4">
            <div className="relative">
              <div className="absolute left-4 right-4 top-4 h-[2px] bg-white/30"></div>
              <div
                className="absolute left-4 top-4 h-[2px] bg-white transition-all duration-500"
                style={{
                  width: steps.length > 1 ? `calc((100% - 2rem) * ${(currentStep - 1) / (steps.length - 1)})` : '0%'
                }}
              ></div>

              <div className="relative grid grid-cols-3 gap-2">
                {steps.map((label, index) => {
                  const stepNumber = index + 1;
                  const isCompleted = stepNumber < currentStep;
                  const isActive = stepNumber === currentStep;

                  return (
                    <div key={label} className="flex flex-col items-center text-center">
                      <div
                        className={`w-8 h-8 rounded-full border flex items-center justify-center text-xs font-bold transition-all duration-300 ${
                          isCompleted
                            ? 'bg-white text-teal-700 border-white shadow-sm'
                            : isActive
                              ? 'bg-teal-700 text-white border-white shadow-sm ring-2 ring-white/40'
                              : 'bg-white/10 text-white border-white/40'
                        }`}
                      >
                        {isCompleted ? (
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                        ) : (
                          stepNumber
                        )}
                      </div>
                      <p className={`mt-2 text-xs sm:text-sm font-semibold ${isCompleted || isActive ? 'text-white' : 'text-teal-100'}`}>
                        {label}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto bg-white p-6">
          {submitError && (
            <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {submitError}
            </div>
          )}
          {renderStep()}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
          <button onClick={prevStep} className={`px-4 py-2 text-slate-600 hover:text-slate-900 font-medium transition-colors ${currentStep === 1 ? 'invisible' : ''}`}>
            ← Back
          </button>
          <div className="flex items-center gap-3 ml-auto">
            <button onClick={handleClose} className="px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors font-medium text-slate-700">Cancel</button>
            {currentStep < 3 ? (
              <button onClick={nextStep} className="px-6 py-2.5 bg-teal-600 text-white font-semibold rounded-lg hover:bg-teal-700 transition-all shadow-sm">Next Step</button>
            ) : (
              <button
                onClick={handleSave}
                disabled={loading}
                className="px-6 py-2.5 bg-emerald-600 text-white font-semibold rounded-lg hover:bg-emerald-700 transition-all shadow-sm disabled:cursor-not-allowed disabled:opacity-70"
              >
                {loading ? 'Saving...' : 'Save Entry'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  return pageMode ? (
    <Layout title="Add Financial Entry">{content}</Layout>
  ) : content;
};

export default EntryModal;