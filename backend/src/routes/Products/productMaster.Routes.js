import express from 'express';
import {
    upload,
    createProduct,
    getAllProducts,
    getProductById,
    updateProduct,
    deleteProduct,
    deleteProductImage,
    bulkDeleteProducts
} from '../../controllers/Products/productMaster.Controller.js';

const productMasterRouter = express.Router();

// Product routes
productMasterRouter.post('/', upload, createProduct);
productMasterRouter.get('/', getAllProducts);
productMasterRouter.get('/:id', getProductById);
productMasterRouter.put('/:id', upload, updateProduct);
productMasterRouter.delete('/:id', deleteProduct);
productMasterRouter.delete('/:id/image', deleteProductImage);
productMasterRouter.delete('/bulk/delete', bulkDeleteProducts);

export default productMasterRouter;