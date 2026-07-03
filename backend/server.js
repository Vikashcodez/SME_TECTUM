import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

import pool, { testConnection, createTables } from './src/config/database.js';
import authRouter from './src/routes/auth.Routes.js';
import companyRouter from './src/routes/company.Routes.js';
import financeRouter from './src/routes/finance/finance.Routes.js';
import supplierMasterRouter from './src/routes/supplier/supplierMaster.Routes.js';
import monthlySupplierEntryRouter from './src/routes/supplier/monthlySupplierEntry.Routes.js';
import monthlyDeliveryRouter from './src/routes/operations/monthlyDelevery.Routes.js';
import monthlyQualityRouter from './src/routes/operations/monthlyQuality.Routes.js';
import monthlyProductionRouter from './src/routes/operations/monthlyProduction.Routes.js';
import inventorySupplyRouter from './src/routes/operations/inventorySupply.Routes.js';
import oemReadinessRouter from './src/routes/deliveryPerformace/oemReadiness.Routes.js';
import customerRouter from './src/routes/customer.Routes.js';
import rawMaterialRouter from './src/routes/RawMaterials/rawMaterial.Routes.js';
import rawMaterialInventoryRouter from './src/routes/RawMaterials/rawMaterialInventory.Routes.js';
import productMasterRouter from './src/routes/Products/productMaster.Routes.js';
import monthlyComplianceRouter from './src/routes/compilance/monthlyCompliance.Routes.js'
import PFfillingRouter from './src/routes/compilance/PFfilling.Routes.js'
import ESIfillingRouter from './src/routes/compilance/ESIfilling.Routes.js'
import monthlyTDSRoute from './src/routes/compilance/MonthlyTDS.Routes.js';
import quaterlyTDSRouter from './src/routes/compilance/quaterlyTDS.Routes.js';
import cerficationRouter from './src/routes/compilance/Certifications.Routes.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// IMPORTANT: Serve static files from the correct path
// Since uploads is inside src folder, use this:
app.use('/uploads', express.static(path.join(__dirname, 'src', 'uploads')));
// OR if uploads is directly in the project root, use this instead:
// app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/api/auth', authRouter);
app.use('/api/companies', companyRouter);
app.use('/api/financials', financeRouter);
app.use('/api/supplier-master', supplierMasterRouter);
app.use('/api/monthly-supplier-entry', monthlySupplierEntryRouter);
app.use('/api/monthly-delivery', monthlyDeliveryRouter);
app.use('/api/monthly-quality', monthlyQualityRouter);
app.use('/api/monthly-production', monthlyProductionRouter);
app.use('/api/inventory-supply', inventorySupplyRouter);
app.use('/api/oem-readiness', oemReadinessRouter);
app.use('/api/customers', customerRouter);
app.use('/api/raw-materials', rawMaterialRouter);
app.use('/api/raw-material-inventory', rawMaterialInventoryRouter);
app.use('/api/products', productMasterRouter);
app.use('/api/compliance-monthly', monthlyComplianceRouter);
app.use('/api/pf-filing', PFfillingRouter);
app.use('/api/esi-filing', ESIfillingRouter); 
app.use('/api/tds-payment', monthlyTDSRoute);
app.use('/api/tds-quarterly', quaterlyTDSRouter);
app.use('/api/compliance-certifications', cerficationRouter);

// Health check route
app.get('/health', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Server is running',
        timestamp: new Date().toISOString()
    });
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({
        success: false,
        message: 'Something went wrong!',
        error: err.message
    });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'Route not found'
    });
});

// Initialize database and start server
const startServer = async () => {
    try {
        // Test database connection
        const isConnected = await testConnection();
        if (!isConnected) {
            console.error('Failed to connect to database. Exiting...');
            process.exit(1);
        }
        
        // Create tables
        await createTables();
        
        // Start server
        app.listen(PORT, () => {
            console.log(`🚀 Server is running on port ${PORT}`);
            console.log(`📝 API URL: http://localhost:${PORT}/api/auth`);
            console.log(`✅ Health check: http://localhost:${PORT}/health`);
            console.log(`📁 Uploads path: ${path.join(__dirname, 'src', 'uploads')}`);
        });
    } catch (error) {
        console.error('Failed to start server:', error);
        process.exit(1);
    }
};

startServer();