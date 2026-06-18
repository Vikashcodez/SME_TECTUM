import pool from '../../config/database.js';
import bcrypt from 'bcrypt'; // Make sure to install: npm install bcrypt

// Create a new supplier
export const createSupplier = async (req, res) => {
    try {
        const {
            company_id,
            supplier_name,
            gstin,
            pan,
            contact_person,
            phone,
            email,
            address,
            city,
            state,
            country,
            password,
            raw_materials // Array of raw material objects or strings
        } = req.body;

        // Validate required fields
        if (!company_id || !supplier_name || !password) {
            return res.status(400).json({
                success: false,
                message: 'Company ID, Supplier Name, and Password are required'
            });
        }

        // Start a transaction
        const client = await pool.connect();
        
        try {
            await client.query('BEGIN');

            // Hash the password before storing
            const saltRounds = 10;
            const hashedPassword = await bcrypt.hash(password, saltRounds);

            // Insert supplier
            const supplierQuery = `
                INSERT INTO suppliers_master (
                    company_id, supplier_name, gstin, pan, contact_person, 
                    phone, email, address, city, state, country, password
                ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
                RETURNING supplier_id, company_id, supplier_name, gstin, pan, 
                          contact_person, phone, email, address, city, state, 
                          country, created_at, updated_at
            `;

            const supplierValues = [
                company_id, 
                supplier_name, 
                gstin || null, 
                pan || null,
                contact_person || null, 
                phone || null, 
                email || null, 
                address || null, 
                city || null, 
                state || null, 
                country || null, 
                hashedPassword
            ];

            const supplierResult = await client.query(supplierQuery, supplierValues);
            const supplier = supplierResult.rows[0];

            // Insert raw materials if provided
            let rawMaterialsInserted = [];
            if (raw_materials && Array.isArray(raw_materials) && raw_materials.length > 0) {
                const rawMaterialQuery = `
                    INSERT INTO supplier_raw_materials (
                        supplier_id, raw_material_name, hsn_code
                    ) VALUES ($1, $2, $3)
                    RETURNING raw_material_id, raw_material_name, hsn_code, created_at
                `;

                for (const material of raw_materials) {
                    let materialName, hsnCode;
                    
                    // Handle both string and object formats
                    if (typeof material === 'string') {
                        materialName = material;
                        hsnCode = null;
                    } else if (typeof material === 'object') {
                        materialName = material.raw_material_name || material.name;
                        hsnCode = material.hsn_code || material.hsnCode || null;
                    } else {
                        continue; // Skip invalid entries
                    }

                    if (!materialName) continue;

                    const materialValues = [
                        supplier.supplier_id,
                        materialName,
                        hsnCode
                    ];

                    const materialResult = await client.query(rawMaterialQuery, materialValues);
                    rawMaterialsInserted.push(materialResult.rows[0]);
                }
            }

            await client.query('COMMIT');

            res.status(201).json({
                success: true,
                message: 'Supplier created successfully with raw materials',
                data: {
                    supplier: supplier,
                    raw_materials: rawMaterialsInserted
                }
            });

        } catch (error) {
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }

    } catch (error) {
        console.error('Error creating supplier:', error);
        
        // Handle duplicate email or other unique constraint violations
        if (error.code === '23505') {
            return res.status(409).json({
                success: false,
                message: 'Supplier with this email or GSTIN already exists',
                error: error.detail
            });
        }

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

        // Exclude password field from results
        let query = `
            SELECT s.supplier_id, s.company_id, s.supplier_name, s.gstin, s.pan,
                   s.contact_person, s.phone, s.email, s.address, s.city, 
                   s.state, s.country, s.created_at, s.updated_at,
                   c.company_name 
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

        // Exclude password field
        const query = `
            SELECT s.supplier_id, s.company_id, s.supplier_name, s.gstin, s.pan,
                   s.contact_person, s.phone, s.email, s.address, s.city, 
                   s.state, s.country, s.created_at, s.updated_at,
                   c.company_name 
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
            pan,
            contact_person,
            phone,
            email,
            address,
            city,
            state,
            country,
            password
        } = req.body;

        // Check if supplier exists
        const checkQuery = 'SELECT supplier_id FROM suppliers_master WHERE supplier_id = $1';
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
        if (pan !== undefined) {
            updates.push(`pan = $${valueCounter++}`);
            values.push(pan);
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
        if (password !== undefined && password !== '') {
            // Hash the new password
            const saltRounds = 10;
            const hashedPassword = await bcrypt.hash(password, saltRounds);
            updates.push(`password = $${valueCounter++}`);
            values.push(hashedPassword);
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
            RETURNING supplier_id, company_id, supplier_name, gstin, pan,
                      contact_person, phone, email, address, city, state,
                      country, created_at, updated_at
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
        
        if (error.code === '23505') {
            return res.status(409).json({
                success: false,
                message: 'Duplicate entry found',
                error: error.detail
            });
        }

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
        const checkQuery = 'SELECT supplier_id FROM suppliers_master WHERE supplier_id = $1';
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
        
        // Handle foreign key constraints
        if (error.code === '23503') {
            return res.status(400).json({
                success: false,
                message: 'Cannot delete supplier as it has associated records',
                error: error.detail
            });
        }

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

        // Exclude password field
        let query = `
            SELECT s.supplier_id, s.company_id, s.supplier_name, s.gstin, s.pan,
                   s.contact_person, s.phone, s.email, s.address, s.city, 
                   s.state, s.country, s.created_at, s.updated_at,
                   c.company_name 
            FROM suppliers_master s
            LEFT JOIN company c ON s.company_id = c.company_id
            WHERE 
                s.supplier_name ILIKE $1 OR
                s.gstin ILIKE $1 OR
                s.pan ILIKE $1 OR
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

// Get suppliers by company_id
export const getSuppliersByCompanyId = async (req, res) => {
    try {
        const { company_id } = req.params;
        
        // Exclude password field
        const query = `
            SELECT s.supplier_id, s.company_id, s.supplier_name, s.gstin, s.pan,
                   s.contact_person, s.phone, s.email, s.address, s.city, 
                   s.state, s.country, s.created_at, s.updated_at,
                   c.company_name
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
    } catch (error) {
        console.error('Error fetching suppliers by company_id:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
};

// Supplier login (additional utility function)
// export const supplierLogin = async (req, res) => {
//     try {
//         const { email, password } = req.body;

//         if (!email || !password) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'Email and password are required'
//             });
//         }

//         const query = `
//             SELECT s.*, c.company_name 
//             FROM suppliers_master s
//             LEFT JOIN company c ON s.company_id = c.company_id
//             WHERE s.email = $1
//         `;

//         const result = await pool.query(query, [email]);

//         if (result.rows.length === 0) {
//             return res.status(401).json({
//                 success: false,
//                 message: 'Invalid email or password'
//             });
//         }

//         const supplier = result.rows[0];
        
//         // Compare password
//         const isPasswordValid = await bcrypt.compare(password, supplier.password);
        
//         if (!isPasswordValid) {
//             return res.status(401).json({
//                 success: false,
//                 message: 'Invalid email or password'
//             });
//         }

//         // Remove password from response
//         delete supplier.password;

//         res.status(200).json({
//             success: true,
//             message: 'Login successful',
//             data: supplier
//         });
//     } catch (error) {
//         console.error('Error during supplier login:', error);
//         res.status(500).json({
//             success: false,
//             message: 'Internal server error',
//             error: error.message
//         });
//     }
// };