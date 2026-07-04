import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';

// Pages
import Login from './Pages/Login';
import Register from './Pages/Register';
import AdminDashboard from './Pages/AdminDashboard';
import UserDashboard from './Pages/UserDashboard';
import BusinessProfile from './Pages/BusinessProfile';
import FinanceDasboard from './Pages/Finance/Dashboard';
import EntryModal from './Pages/Finance/EntryModal';
import SupplierDashboard from './Pages/Supplier/Dashboard'
import { HubPage } from './Pages/Supplier/HubPage';
import { MasterPage } from './Pages/Supplier/SupplierMasterForm';
import { EntryPage } from './Pages/Supplier/MonthlyEntryForm';
import  DeliveryManagement from './Pages/Operations/DeliveryManagement';
import QualityManagement from './Pages/Operations/QualityManagement';
import ProductionManagement from './Pages/Operations/ProductionManagement';
import InventorySupplyManagement from './Pages/Operations/InventorySupplyManagement';
import Layout from './components/layout/Layout';
import OperationsDashboard from './Pages/Operations/OperationsDashboard';
import OEMReadinessManagement from './Pages/DeliveryPerformace/oemReadiness';
import DeliveryPerformanceDashboard from './Pages/DeliveryPerformace/deliveryPerformaceDashboard';
import QualityControlDashboard from './Pages/Quality/QualityControlDashboard';
import InventorySupplyChainDashboard from './Pages/Inventory&Supply/Dashboard';
import GSTFilingForm from './Pages/Compliance/GSTFilingCompliance';
import StatutoryFilingTracker from './Pages/Compliance/PFfillingForm';
import ESIFilingsForm from './Pages/Compliance/ESIfilling';
import LicensesEnvironment from './Pages/Compliance/TdsForms';
import CustomerMasterForm from './Pages/Supplier/customerMaster';
import RawMaterialManagement from './Pages/rawMaterials/rawMaterialMaster';
import RawMaterialInventory from './Pages/rawMaterials/rawMaterialInventory';
import ProductManagement from './Pages/rawMaterials/productMaster';
import ComplianceManagement from './Pages/Compliance/ComplianceManagement';
import PFFilingManagement from './Pages/Compliance/pfManagement';
import TDSQuarterlyReturns from './Pages/Compliance/QuaterlyTDS';
import ComplianceLicenses from './Pages/Compliance/Certification';
import ComplianceDashboard from './Pages/Compliance/Dashboard';

const FinanceEntryPage = () => {
  const navigate = useNavigate();
  return <EntryModal pageMode={true} onClose={() => navigate('/FinacleReport')} />;
};

const dataEntryPages = [
  { path: '/data-entry/business-profile', element: <BusinessProfile /> },
];

const App = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Admin Dashboard - Only for super admin */}
          <Route
            path="/admin-dashboard"
            element={
              <ProtectedRoute requiredRole="admin">
                <AdminDashboard />
              </ProtectedRoute>
            }
          />

          {/* User Dashboard - For all authenticated users */}
          <Route
            path="/user-dashboard"
            element={
              <ProtectedRoute>
                <UserDashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/FinacleReport"
            element={
              <ProtectedRoute>
                <FinanceDasboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/financial/new"
            element={
              <ProtectedRoute>
                <FinanceEntryPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/supplier-dashboard"
            element={
              <ProtectedRoute>
                <SupplierDashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/hub"
            element={
              <ProtectedRoute>
                <HubPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/supplier-master"
            element={
              <ProtectedRoute>
                <MasterPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/supplier-entry"
            element={
              <ProtectedRoute>
                <EntryPage />
              </ProtectedRoute>
            }
          />  

          <Route
            path="/delivery-management"
            element={
              <ProtectedRoute>
                <Layout title="Operations">
                  <DeliveryManagement />
                </Layout>
              </ProtectedRoute>
            }
          /> 

          <Route
            path="/quality-management"
            element={
              <ProtectedRoute>
                <Layout title="Operations">
                  <QualityManagement />
                </Layout>
              </ProtectedRoute>
            }
          /> 


          
          <Route
            path="/production-management"
            element={
              <ProtectedRoute>
                <Layout title="Operations">
                  <ProductionManagement />
                </Layout>
              </ProtectedRoute>
            }
          /> 

          <Route
            path="/inventory-supply-management"
            element={
              <ProtectedRoute>
                <Layout title="Operations">
                  <InventorySupplyManagement />
                </Layout>
              </ProtectedRoute>
            }
          /> 

            <Route
            path="/operations-dashboard"
            element={
              <ProtectedRoute>
                <Layout title="Operations">
                  <OperationsDashboard />
                </Layout>
              </ProtectedRoute>
            }
          /> 

           <Route
            path="/oem-readiness-management"
            element={
              <ProtectedRoute>
                <Layout title="Operations">
                  <OEMReadinessManagement />
                </Layout>
              </ProtectedRoute>
            }
          /> 

        

           <Route
            path="/delivery-performance-dashboard"
            element={
              <ProtectedRoute>
                <Layout title="Operations">
                  <DeliveryPerformanceDashboard />
                </Layout>
              </ProtectedRoute>
            }
          /> 


          <Route
            path="/quality-control-dashboard"
            element={
              <ProtectedRoute>
                <Layout title="Quality Control">
                  <QualityControlDashboard />
                </Layout>
              </ProtectedRoute>
            }
          /> 

           <Route
            path="/pf-filing-form"
            element={
              <ProtectedRoute>
                <Layout title="PF Filing">
                  <ComplianceManagement />
                </Layout>
              </ProtectedRoute>
            }
          /> 

          <Route
            path="/gst-filing-form"
            element={
              <ProtectedRoute>
                <Layout title="GST Filing">
                  <PFFilingManagement />
                </Layout>
              </ProtectedRoute>
            }
          /> 

          <Route
            path="/tds-filing-form"
            element={
              <ProtectedRoute>
                <Layout title="TDS Filing">
                  <LicensesEnvironment />
                </Layout>
              </ProtectedRoute>
            }
          /> 

           <Route
            path="/tds-quarterly-filing-form"
            element={
              <ProtectedRoute>
                <Layout title="TDS Quarterly Filing">
                  <TDSQuarterlyReturns />
                </Layout>
              </ProtectedRoute>
            }
          /> 

          <Route
            path="/compliance-licenses"
            element={
              <ProtectedRoute>
                <Layout title="Compliance & Licenses">
                  <ComplianceLicenses />
                </Layout>
              </ProtectedRoute>
            }
          /> 

           <Route
            path="/compliance-dashboard"
            element={
              <ProtectedRoute>
                <Layout title="Compliance Dashboard">
                  <ComplianceDashboard />
                </Layout>
              </ProtectedRoute>
            }
          /> 

          <Route
            path="/inventory-supply-dashboard"
            element={
              <ProtectedRoute>
                <Layout title="Inventory Supply">
                  <InventorySupplyChainDashboard />
                </Layout>
              </ProtectedRoute>
            }
          /> 

          <Route
            path="/esi-filing-form"
            element={
              <ProtectedRoute>
                <Layout title="ESI Filing">
                  <ESIFilingsForm/>
                </Layout>
              </ProtectedRoute>
            }
          /> 

          <Route
            path="/customer-master"
            element={
              <ProtectedRoute>
                <Layout title="Customer Master">
                  <CustomerMasterForm/>
                </Layout>
              </ProtectedRoute>
            }
          /> 

           <Route
            path="/raw-material-master"
            element={
              <ProtectedRoute>
                <Layout title="Raw Material Master">
                  <RawMaterialManagement/>
                </Layout>
              </ProtectedRoute>
            }
          /> 

           <Route
            path="/raw-material-inventory"
            element={
              <ProtectedRoute>
                <Layout title="Raw Material Inventory">
                  <RawMaterialInventory />
                </Layout>
              </ProtectedRoute>
            }
          /> 

          <Route
            path="/product-master"
            element={
              <ProtectedRoute>
                <Layout title="Product Master">
                  <ProductManagement />
                </Layout>
              </ProtectedRoute>
            }
          /> 


          {dataEntryPages.map(({ path, element }) => (
            <Route
              key={path}
              path={path}
              element={
                <ProtectedRoute>
                  {element}
                </ProtectedRoute>
              }
            />
          ))}

          {/* Default redirect to login */}
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
};

export default App;