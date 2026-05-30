import express from 'express';
import {
  createInventoryEntry,
  updateInventoryEntry,
  deleteInventoryEntry,
  getAllInventoryEntries,
  getInventoryEntryById,
  getInventorySummary,
  getInventoryTrend,
  bulkCreateInventoryEntries,
  getStockValuation
} from '../../controllers/operations/inventrorySupply.Controller.js';

const inventorySupplyRouter = express.Router();


inventorySupplyRouter.post('/', createInventoryEntry);
inventorySupplyRouter.post('/bulk', bulkCreateInventoryEntries);
inventorySupplyRouter.get('/summary', getInventorySummary);
inventorySupplyRouter.get('/trend', getInventoryTrend);
inventorySupplyRouter.get('/stock-valuation', getStockValuation);
inventorySupplyRouter.get('/', getAllInventoryEntries);
inventorySupplyRouter.get('/:inventory_entry_id', getInventoryEntryById);
inventorySupplyRouter.put('/:inventory_entry_id', updateInventoryEntry);
inventorySupplyRouter.delete('/:inventory_entry_id', deleteInventoryEntry);

export default inventorySupplyRouter;