import express from 'express';
import {
    createSupplier,
    getAllSuppliers,
    getSupplierById,
    updateSupplier,
    deleteSupplier,
    searchSuppliers
} from '../../controllers/supplier/supplierMaster.Controller.js';

const supplierMasterRouter = express.Router();

supplierMasterRouter.post('/', createSupplier);
supplierMasterRouter.get('/', getAllSuppliers);
supplierMasterRouter.get('/search', searchSuppliers);
supplierMasterRouter.get('/:id', getSupplierById);
supplierMasterRouter.put('/:id', updateSupplier);
supplierMasterRouter.delete('/:id', deleteSupplier);

export default supplierMasterRouter;