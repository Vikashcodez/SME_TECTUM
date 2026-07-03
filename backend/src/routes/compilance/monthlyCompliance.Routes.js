import express from 'express';
import {
    createComplianceEntry,
    updateComplianceEntry,
    getComplianceEntry,
    getAllComplianceEntries
} from '../../controllers/compliance/monthlyCompliance.Controller.js';

const monthlyComplianceRouter = express.Router();

monthlyComplianceRouter.post('/', createComplianceEntry);
monthlyComplianceRouter.get('/', getAllComplianceEntries);
monthlyComplianceRouter.put('/:entry_id', updateComplianceEntry);
monthlyComplianceRouter.get('/:entry_id', getComplianceEntry);

export default monthlyComplianceRouter;
