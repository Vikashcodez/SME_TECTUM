import express from 'express';
import {
  createProductionEntry,
  updateProductionEntry,
  deleteProductionEntry,
  getAllProductionEntries,
  getProductionEntryById,
  getProductionSummary,
  getProductionTrend,
  bulkCreateProductionEntries
} from '../../controllers/operations/monthlyProduction.Controller.js';

const monthlyProductionRouter = express.Router();


monthlyProductionRouter.post('/', createProductionEntry);
monthlyProductionRouter.post('/bulk', bulkCreateProductionEntries);
monthlyProductionRouter.put('/:production_entry_id', updateProductionEntry);
monthlyProductionRouter.delete('/:production_entry_id', deleteProductionEntry);
monthlyProductionRouter.get('/', getAllProductionEntries);
monthlyProductionRouter.get('/:production_entry_id', getProductionEntryById);
monthlyProductionRouter.get('/summary', getProductionSummary);
monthlyProductionRouter.get('/trend', getProductionTrend);

export default monthlyProductionRouter;