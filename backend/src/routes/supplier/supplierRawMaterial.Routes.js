import express from 'express';
import {
    createRawMaterial,
    createBulkRawMaterials,
    getAllRawMaterials,
    getRawMaterialById,
    getRawMaterialsBySupplierId,
    getRawMaterialsBySupplierIdPaginated,
    updateRawMaterial,
    deleteRawMaterial,
    deleteAllRawMaterialsBySupplier,
    searchRawMaterials,
    getRawMaterialCountBySupplier
} from '../../controllers/supplier/supplierRawMaterial.Controller.js';

const supplierRawMaterialRouter = express.Router();


supplierRawMaterialRouter.post('/:supplier_id/raw-materials', createRawMaterial);
supplierRawMaterialRouter.post('/:supplier_id/raw-materials/bulk', createBulkRawMaterials);
supplierRawMaterialRouter.get('/', getAllRawMaterials);
supplierRawMaterialRouter.get('/search', searchRawMaterials);
supplierRawMaterialRouter.get('/:id', getRawMaterialById);
supplierRawMaterialRouter.get('/:supplier_id/raw-materials', getRawMaterialsBySupplierId);
supplierRawMaterialRouter.get('/:supplier_id/raw-materials/paginated', getRawMaterialsBySupplierIdPaginated);
supplierRawMaterialRouter.get('/:supplier_id/raw-materials/count', getRawMaterialCountBySupplier);
supplierRawMaterialRouter.put('/:id', updateRawMaterial);
supplierRawMaterialRouter.delete('/:id', deleteRawMaterial);
supplierRawMaterialRouter.delete('/:supplier_id/raw-materials', deleteAllRawMaterialsBySupplier);

export default supplierRawMaterialRouter;