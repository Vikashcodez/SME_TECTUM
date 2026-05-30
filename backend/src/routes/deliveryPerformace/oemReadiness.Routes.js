import express from 'express';
import {
  createOEMReadinessEntry,
  updateOEMReadinessEntry,
  deleteOEMReadinessEntry,
  getAllOEMReadinessEntries,
  getOEMReadinessEntryById,
  getOEMReadinessSummary,
  getOEMReadinessTrend,
  bulkCreateOEMReadinessEntries
} from '../../controllers/deliveryPerformance/oemReadiness.Controller.js';

const oemReadinessRouter = express.Router();


oemReadinessRouter.post('/', createOEMReadinessEntry);
oemReadinessRouter.post('/bulk', bulkCreateOEMReadinessEntries);
oemReadinessRouter.get('/summary', getOEMReadinessSummary);
oemReadinessRouter.get('/trend', getOEMReadinessTrend);
oemReadinessRouter.get('/', getAllOEMReadinessEntries);
oemReadinessRouter.get('/:oem_readiness_id', getOEMReadinessEntryById);
oemReadinessRouter.put('/:oem_readiness_id', updateOEMReadinessEntry);
oemReadinessRouter.delete('/:oem_readiness_id', deleteOEMReadinessEntry);

export default oemReadinessRouter;