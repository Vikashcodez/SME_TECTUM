import express from 'express';
import {
    getAllRawMaterials,
    getRawMaterialById,
    searchRawMaterials,
    createRawMaterial,
    updateRawMaterial,
    deleteRawMaterial,
    bulkDeleteRawMaterials
} from '../../controllers/RawMaterials/rawMaterial.Controller.js';

const rawMaterialRouter = express.Router();


rawMaterialRouter.get('/', getAllRawMaterials);
rawMaterialRouter.get('/search', searchRawMaterials);
rawMaterialRouter.get('/:id', getRawMaterialById);
rawMaterialRouter.post('/', createRawMaterial);
rawMaterialRouter.put('/:id', updateRawMaterial);
rawMaterialRouter.delete('/:id', deleteRawMaterial);
rawMaterialRouter.delete('/bulk/delete', bulkDeleteRawMaterials);

export default rawMaterialRouter;