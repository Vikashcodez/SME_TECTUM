import pool from '../../config/database.js'; 

// Create a new supplier
export const createSupplier = async (req, res) => {
    try {
        const {
            company_id,
            supplier_name,
            gstin,
            contact_person,
            phone,
            email,
            address,
            city,
            state,
            country
        } = req.body;

        // Validate required fields
        if (!company_id || !supplier_name) {
            return res.status(400).json({
                success: false,
                message: 'Company ID and Supplier Name are required'
            });
        }

        const query = `
            INSERT INTO suppliers_master (
                company_id, supplier_name, gstin, contact_person, 
                phone, email, address, city, state, country
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
            RETURNING *
        `;

        const values = [company_id, supplier_name, gstin, contact_person, 
                        phone, email, address, city, state, country];

        const result = await pool.query(query, values);

        res.status(201).json({
            success: true,
            message: 'Supplier created successfully',
            data: result.rows[0]
        });
    } catch (error) {
        console.error('Error creating supplier:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
};

// Get all suppliers
export const getAllSuppliers = async (req, res) => {
    try {
        const { company_id, page = 1, limit = 10 } = req.query;
        const offset = (page - 1) * limit;

        let query = `
            SELECT s.*, c.company_name 
            FROM suppliers_master s
            LEFT JOIN company c ON s.company_id = c.company_id
        `;
        let values = [];
        let countQuery = 'SELECT COUNT(*) FROM suppliers_master';
        let countValues = [];

        // Filter by company_id if provided
        if (company_id) {
            query += ` WHERE s.company_id = $1`;
            countQuery += ` WHERE company_id = $1`;
            values.push(company_id);
            countValues.push(company_id);
        }

        // Add pagination
        query += ` ORDER BY s.supplier_id DESC LIMIT $${values.length + 1} OFFSET $${values.length + 2}`;
        values.push(limit, offset);

        // Get total count
        const totalResult = await pool.query(countQuery, countValues);
        const total = parseInt(totalResult.rows[0].count);

        // Get suppliers
        const result = await pool.query(query, values);

        res.status(200).json({
            success: true,
            message: 'Suppliers retrieved successfully',
            data: result.rows,
            pagination: {
                currentPage: parseInt(page),
                totalPages: Math.ceil(total / limit),
                totalItems: total,
                itemsPerPage: parseInt(limit)
            }
        });
    } catch (error) {
        console.error('Error fetching suppliers:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
};

// Get supplier by ID
export const getSupplierById = async (req, res) => {
    try {
        const { id } = req.params;

        const query = `
            SELECT s.*, c.company_name 
            FROM suppliers_master s
            LEFT JOIN company c ON s.company_id = c.company_id
            WHERE s.supplier_id = $1
        `;

        const result = await pool.query(query, [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Supplier not found'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Supplier retrieved successfully',
            data: result.rows[0]
        });
    } catch (error) {
        console.error('Error fetching supplier:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
};

// Update supplier
export const updateSupplier = async (req, res) => {
    try {
        const { id } = req.params;
        const {
            supplier_name,
            gstin,
            contact_person,
            phone,
            email,
            address,
            city,
            state,
            country
        } = req.body;

        // Check if supplier exists
        const checkQuery = 'SELECT * FROM suppliers_master WHERE supplier_id = $1';
        const checkResult = await pool.query(checkQuery, [id]);

        if (checkResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Supplier not found'
            });
        }

        // Build dynamic update query
        const updates = [];
        const values = [];
        let valueCounter = 1;

        if (supplier_name !== undefined) {
            updates.push(`supplier_name = $${valueCounter++}`);
            values.push(supplier_name);
        }
        if (gstin !== undefined) {
            updates.push(`gstin = $${valueCounter++}`);
            values.push(gstin);
        }
        if (contact_person !== undefined) {
            updates.push(`contact_person = $${valueCounter++}`);
            values.push(contact_person);
        }
        if (phone !== undefined) {
            updates.push(`phone = $${valueCounter++}`);
            values.push(phone);
        }
        if (email !== undefined) {
            updates.push(`email = $${valueCounter++}`);
            values.push(email);
        }
        if (address !== undefined) {
            updates.push(`address = $${valueCounter++}`);
            values.push(address);
        }
        if (city !== undefined) {
            updates.push(`city = $${valueCounter++}`);
            values.push(city);
        }
        if (state !== undefined) {
            updates.push(`state = $${valueCounter++}`);
            values.push(state);
        }
        if (country !== undefined) {
            updates.push(`country = $${valueCounter++}`);
            values.push(country);
        }

        updates.push(`updated_at = CURRENT_TIMESTAMP`);

        if (updates.length === 1) {
            return res.status(400).json({
                success: false,
                message: 'No fields to update'
            });
        }

        const query = `
            UPDATE suppliers_master 
            SET ${updates.join(', ')}
            WHERE supplier_id = $${valueCounter}
            RETURNING *
        `;
        values.push(id);

        const result = await pool.query(query, values);

        res.status(200).json({
            success: true,
            message: 'Supplier updated successfully',
            data: result.rows[0]
        });
    } catch (error) {
        console.error('Error updating supplier:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
};

// Delete supplier
export const deleteSupplier = async (req, res) => {
    try {
        const { id } = req.params;

        // Check if supplier exists
        const checkQuery = 'SELECT * FROM suppliers_master WHERE supplier_id = $1';
        const checkResult = await pool.query(checkQuery, [id]);

        if (checkResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Supplier not found'
            });
        }

        const query = 'DELETE FROM suppliers_master WHERE supplier_id = $1 RETURNING supplier_id';
        const result = await pool.query(query, [id]);

        res.status(200).json({
            success: true,
            message: 'Supplier deleted successfully',
            data: { supplier_id: result.rows[0]?.supplier_id }
        });
    } catch (error) {
        console.error('Error deleting supplier:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
};

// Search suppliers
export const searchSuppliers = async (req, res) => {
    try {
        const { search, company_id } = req.query;
        
        if (!search) {
            return res.status(400).json({
                success: false,
                message: 'Search term is required'
            });
        }

        let query = `
            SELECT s.*, c.company_name 
            FROM suppliers_master s
            LEFT JOIN company c ON s.company_id = c.company_id
            WHERE 
                s.supplier_name ILIKE $1 OR
                s.gstin ILIKE $1 OR
                s.contact_person ILIKE $1 OR
                s.phone ILIKE $1 OR
                s.email ILIKE $1
        `;
        let values = [`%${search}%`];

        if (company_id) {
            query += ` AND s.company_id = $2`;
            values.push(company_id);
        }

        query += ` ORDER BY s.supplier_name LIMIT 50`;

        const result = await pool.query(query, values);

        res.status(200).json({
            success: true,
            message: 'Suppliers searched successfully',
            data: result.rows,
            count: result.rows.length
        });
    } catch (error) {
        console.error('Error searching suppliers:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
};

// Supplier By company_id 
export const getSuppliersByCompanyId = async (req, res) => {
    try {
        const { company_id } = req.params;
        const query = `
            SELECT s.*, c.company_name
            FROM suppliers_master s
            LEFT JOIN company c ON s.company_id = c.company_id
            WHERE s.company_id = $1
            ORDER BY s.supplier_name
        `;
        const result = await pool.query(query, [company_id]);
        res.status(200).json({
            success: true,
            message: 'Suppliers retrieved successfully',
            data: result.rows
        });
    }
    catch (error) {
        console.error('Error fetching suppliers by company_id:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
};