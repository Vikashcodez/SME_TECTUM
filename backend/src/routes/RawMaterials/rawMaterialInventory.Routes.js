import express from 'express';
import {
    getAllInventory,
    getInventoryByCompany,
    getInventoryByMaterial,
    getInventorySummary,
    getFilteredInventory
} from '../../controllers/RawMaterials/rawMaterialInventory.Controller.js';

const rawMaterialInventoryRouter = express.Router();


rawMaterialInventoryRouter.get('/', getAllInventory);
rawMaterialInventoryRouter.get('/summary', getInventorySummary);
rawMaterialInventoryRouter.get('/filter', getFilteredInventory);
rawMaterialInventoryRouter.get('/company/:companyId', getInventoryByCompany);
rawMaterialInventoryRouter.get('/material/:materialId', getInventoryByMaterial);

export default rawMaterialInventoryRouter;