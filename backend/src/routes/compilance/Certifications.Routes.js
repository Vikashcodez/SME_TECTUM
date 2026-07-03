import express from 'express';
import {
    createComplianceLicense,
    updateComplianceLicense,
    getComplianceLicenseById,
    getAllComplianceLicenses
} from '../../controllers/compliance/Certification.Controller.js';

const cerficationRouter = express.Router();


cerficationRouter.post('/', createComplianceLicense);
cerficationRouter.put('/:id', updateComplianceLicense);
cerficationRouter.get('/:id', getComplianceLicenseById);
cerficationRouter.get('/', getAllComplianceLicenses);

export default cerficationRouter;