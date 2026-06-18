import express from 'express';
import {
    createRawMaterial,
    addStock,
    updateRawMaterial,
    deleteRawMaterial,
    getAllRawMaterials,
    getRawMaterialById,
    getStockHistory,
    bulkUpdateStock
} from '../controllers/rawMaterialInventory.Controller.js';

const rawMaterialInventoryRouter = express.Router();

rawMaterialInventoryRouter.post('/', createRawMaterial);
rawMaterialInventoryRouter.post('/stock', addStock);
rawMaterialInventoryRouter.post('/stock/bulk', bulkUpdateStock);
rawMaterialInventoryRouter.get('/', getAllRawMaterials);
rawMaterialInventoryRouter.get('/:inventory_id', getRawMaterialById);
rawMaterialInventoryRouter.get('/:inventory_id/stock-history', getStockHistory);
rawMaterialInventoryRouter.put('/:inventory_id', updateRawMaterial);
rawMaterialInventoryRouter.delete('/:inventory_id', deleteRawMaterial);

export default rawMaterialInventoryRouter;