import express from 'express';
import {
    createMonthlyEntry,
    getAllMonthlyEntries,
    getMonthlyEntryById,
    getEntriesByCompanyAndYear,
    updateMonthlyEntry,
    deleteMonthlyEntry,
    getCompanySummary,
    updateEntryStatus,
    getMonthlyEntriesByCompanyId
} from '../../controllers/supplier/monthlySupplierEntry.Controller.js';

const monthlySupplierEntryRouter = express.Router();

// Basic CRUD routes
monthlySupplierEntryRouter.post('/', createMonthlyEntry);
monthlySupplierEntryRouter.get('/', getAllMonthlyEntries);
monthlySupplierEntryRouter.get('/:id', getMonthlyEntryById);
monthlySupplierEntryRouter.put('/:id', updateMonthlyEntry);
monthlySupplierEntryRouter.delete('/:id', deleteMonthlyEntry);

// Company specific routes
monthlySupplierEntryRouter.get('/company/:companyId/year/:year', getEntriesByCompanyAndYear);
monthlySupplierEntryRouter.get('/company/:companyId/year/:year/summary', getCompanySummary);
monthlySupplierEntryRouter.get('/company/:companyId', getMonthlyEntriesByCompanyId);
// Status update route
monthlySupplierEntryRouter.patch('/:id/status', updateEntryStatus);

export default monthlySupplierEntryRouter;