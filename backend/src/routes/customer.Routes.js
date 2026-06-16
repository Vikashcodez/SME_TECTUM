import express from 'express';
import { 
    createCustomer,
    getAllCustomers,
    getCustomerById,
    updateCustomer,
    deleteCustomer,
    resetPassword 
} from '../controllers/customer.controller.js';

const customerRouter = express.Router();

customerRouter.post('/', createCustomer);
customerRouter.get('/', getAllCustomers);
customerRouter.get('/:id', getCustomerById);
customerRouter.put('/:id', updateCustomer);
customerRouter.delete('/:id', deleteCustomer);
customerRouter.patch('/:id/reset-password', resetPassword);

export default customerRouter;