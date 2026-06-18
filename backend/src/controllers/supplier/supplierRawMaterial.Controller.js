import pool from '../../config/database.js';

// ============================
// CREATE - Add raw material to supplier
// ============================
export const createRawMaterial = async (req, res) => {
    try {
        const { supplier_id } = req.params;
        const { raw_material_name, hsn_code } = req.body;

        // Validate required fields
        if (!supplier_id) {
            return res.status(400).json({
                success: false,
                message: 'Supplier ID is required'
            });
        }

        if (!raw_material_name) {
            return res.status(400).json({
                success: false,
                message: 'Raw material name is required'
            });
        }

        // Check if supplier exists
        const checkSupplier = await pool.query(
            'SELECT supplier_id FROM suppliers_master WHERE supplier_id = $1',
            [supplier_id]
        );

        if (checkSupplier.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Supplier not found'
            });
        }

        // Check for duplicate raw material for the same supplier
        const checkDuplicate = await pool.query(
            'SELECT raw_material_id FROM supplier_raw_materials WHERE supplier_id = $1 AND raw_material_name ILIKE $2',
            [supplier_id, raw_material_name]
        );

        if (checkDuplicate.rows.length > 0) {
            return res.status(409).json({
                success: false,
                message: 'Raw material already exists for this supplier'
            });
        }

        const query = `
            INSERT INTO supplier_raw_materials (
                supplier_id, raw_material_name, hsn_code
            ) VALUES ($1, $2, $3)
            RETURNING raw_material_id, supplier_id, raw_material_name, 
                      hsn_code, created_at, updated_at
        `;

        const values = [supplier_id, raw_material_name, hsn_code || null];
        const result = await pool.query(query, values);

        res.status(201).json({
            success: true,
            message: 'Raw material added successfully',
            data: result.rows[0]
        });

    } catch (error) {
        console.error('Error creating raw material:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
};

// ============================
// CREATE BULK - Add multiple raw materials to supplier
// ============================
export const createBulkRawMaterials = async (req, res) => {
    try {
        const { supplier_id } = req.params;
        const { raw_materials } = req.body;

        if (!supplier_id) {
            return res.status(400).json({
                success: false,
                message: 'Supplier ID is required'
            });
        }

        if (!raw_materials || !Array.isArray(raw_materials) || raw_materials.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Raw materials array is required'
            });
        }

        // Check if supplier exists
        const checkSupplier = await pool.query(
            'SELECT supplier_id FROM suppliers_master WHERE supplier_id = $1',
            [supplier_id]
        );

        if (checkSupplier.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Supplier not found'
            });
        }

        const client = await pool.connect();
        const insertedMaterials = [];
        const errors = [];

        try {
            await client.query('BEGIN');

            for (const material of raw_materials) {
                const { raw_material_name, hsn_code } = material;

                if (!raw_material_name) {
                    errors.push({ 
                        material, 
                        error: 'Raw material name is required' 
                    });
                    continue;
                }

                // Check for duplicate
                const checkDuplicate = await client.query(
                    'SELECT raw_material_id FROM supplier_raw_materials WHERE supplier_id = $1 AND raw_material_name ILIKE $2',
                    [supplier_id, raw_material_name]
                );

                if (checkDuplicate.rows.length > 0) {
                    errors.push({ 
                        material, 
                        error: `Raw material "${raw_material_name}" already exists` 
                    });
                    continue;
                }

                const query = `
                    INSERT INTO supplier_raw_materials (
                        supplier_id, raw_material_name, hsn_code
                    ) VALUES ($1, $2, $3)
                    RETURNING raw_material_id, supplier_id, raw_material_name, 
                              hsn_code, created_at, updated_at
                `;

                const values = [supplier_id, raw_material_name, hsn_code || null];
                const result = await client.query(query, values);
                insertedMaterials.push(result.rows[0]);
            }

            await client.query('COMMIT');

            res.status(201).json({
                success: true,
                message: `${insertedMaterials.length} raw materials added successfully`,
                data: {
                    inserted: insertedMaterials,
                    errors: errors,
                    total_attempted: raw_materials.length,
                    total_inserted: insertedMaterials.length
                }
            });

        } catch (error) {
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }

    } catch (error) {
        console.error('Error creating bulk raw materials:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
};

// ============================
// READ - Get all raw materials
// ============================
export const getAllRawMaterials = async (req, res) => {
    try {
        const { page = 1, limit = 20, search } = req.query;
        const offset = (page - 1) * limit;

        let query = `
            SELECT 
                srm.raw_material_id, 
                srm.supplier_id, 
                srm.raw_material_name, 
                srm.hsn_code,
                srm.created_at, 
                srm.updated_at,
                sm.supplier_name,
                sm.company_id
            FROM supplier_raw_materials srm
            LEFT JOIN suppliers_master sm ON srm.supplier_id = sm.supplier_id
        `;

        let countQuery = 'SELECT COUNT(*) FROM supplier_raw_materials';
        let values = [];
        let countValues = [];
        let whereClauses = [];

        // Search filter
        if (search) {
            whereClauses.push(`(srm.raw_material_name ILIKE $${values.length + 1} OR srm.hsn_code ILIKE $${values.length + 1})`);
            values.push(`%${search}%`);
            countValues.push(`%${search}%`);
        }

        if (whereClauses.length > 0) {
            query += ' WHERE ' + whereClauses.join(' AND ');
            countQuery += ' WHERE ' + whereClauses.join(' AND ');
        }

        // Get total count
        const totalResult = await pool.query(countQuery, countValues);
        const total = parseInt(totalResult.rows[0].count);

        // Add pagination
        query += ` ORDER BY srm.raw_material_name LIMIT $${values.length + 1} OFFSET $${values.length + 2}`;
        values.push(limit, offset);

        const result = await pool.query(query, values);

        res.status(200).json({
            success: true,
            message: 'Raw materials retrieved successfully',
            data: result.rows,
            pagination: {
                currentPage: parseInt(page),
                totalPages: Math.ceil(total / limit),
                totalItems: total,
                itemsPerPage: parseInt(limit)
            }
        });

    } catch (error) {
        console.error('Error fetching raw materials:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
};

// ============================
// READ - Get raw material by ID
// ============================
export const getRawMaterialById = async (req, res) => {
    try {
        const { id } = req.params;

        const query = `
            SELECT 
                srm.raw_material_id, 
                srm.supplier_id, 
                srm.raw_material_name, 
                srm.hsn_code,
                srm.created_at, 
                srm.updated_at,
                sm.supplier_name,
                sm.company_id,
                sm.gstin,
                sm.contact_person,
                sm.phone,
                sm.email
            FROM supplier_raw_materials srm
            LEFT JOIN suppliers_master sm ON srm.supplier_id = sm.supplier_id
            WHERE srm.raw_material_id = $1
        `;

        const result = await pool.query(query, [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Raw material not found'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Raw material retrieved successfully',
            data: result.rows[0]
        });

    } catch (error) {
        console.error('Error fetching raw material:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
};

// ============================
// READ - Get raw materials by supplier ID
// ============================
export const getRawMaterialsBySupplierId = async (req, res) => {
    try {
        const { supplier_id } = req.params;

        // Check if supplier exists
        const checkSupplier = await pool.query(
            'SELECT supplier_id, supplier_name FROM suppliers_master WHERE supplier_id = $1',
            [supplier_id]
        );

        if (checkSupplier.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Supplier not found'
            });
        }

        const query = `
            SELECT 
                raw_material_id, 
                supplier_id, 
                raw_material_name, 
                hsn_code,
                created_at, 
                updated_at
            FROM supplier_raw_materials
            WHERE supplier_id = $1
            ORDER BY raw_material_name
        `;

        const result = await pool.query(query, [supplier_id]);

        res.status(200).json({
            success: true,
            message: 'Raw materials retrieved successfully',
            data: {
                supplier: checkSupplier.rows[0],
                raw_materials: result.rows,
                total_count: result.rows.length
            }
        });

    } catch (error) {
        console.error('Error fetching raw materials by supplier:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
};

// ============================
// READ - Get raw materials by supplier ID with pagination
// ============================
export const getRawMaterialsBySupplierIdPaginated = async (req, res) => {
    try {
        const { supplier_id } = req.params;
        const { page = 1, limit = 10, search } = req.query;
        const offset = (page - 1) * limit;

        // Check if supplier exists
        const checkSupplier = await pool.query(
            'SELECT supplier_id, supplier_name FROM suppliers_master WHERE supplier_id = $1',
            [supplier_id]
        );

        if (checkSupplier.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Supplier not found'
            });
        }

        let query = `
            SELECT 
                raw_material_id, 
                supplier_id, 
                raw_material_name, 
                hsn_code,
                created_at, 
                updated_at
            FROM supplier_raw_materials
            WHERE supplier_id = $1
        `;

        let countQuery = 'SELECT COUNT(*) FROM supplier_raw_materials WHERE supplier_id = $1';
        let values = [supplier_id];
        let countValues = [supplier_id];
        let paramCounter = 2;

        // Search filter
        if (search) {
            query += ` AND (raw_material_name ILIKE $${paramCounter} OR hsn_code ILIKE $${paramCounter})`;
            countQuery += ` AND (raw_material_name ILIKE $${paramCounter} OR hsn_code ILIKE $${paramCounter})`;
            values.push(`%${search}%`);
            countValues.push(`%${search}%`);
            paramCounter++;
        }

        // Get total count
        const totalResult = await pool.query(countQuery, countValues);
        const total = parseInt(totalResult.rows[0].count);

        // Add pagination
        query += ` ORDER BY raw_material_name LIMIT $${paramCounter} OFFSET $${paramCounter + 1}`;
        values.push(limit, offset);

        const result = await pool.query(query, values);

        res.status(200).json({
            success: true,
            message: 'Raw materials retrieved successfully',
            data: {
                supplier: checkSupplier.rows[0],
                raw_materials: result.rows
            },
            pagination: {
                currentPage: parseInt(page),
                totalPages: Math.ceil(total / limit),
                totalItems: total,
                itemsPerPage: parseInt(limit)
            }
        });

    } catch (error) {
        console.error('Error fetching raw materials by supplier:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
};

// ============================
// UPDATE - Update raw material
// ============================
export const updateRawMaterial = async (req, res) => {
    try {
        const { id } = req.params;
        const { raw_material_name, hsn_code } = req.body;

        // Check if raw material exists
        const checkQuery = 'SELECT * FROM supplier_raw_materials WHERE raw_material_id = $1';
        const checkResult = await pool.query(checkQuery, [id]);

        if (checkResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Raw material not found'
            });
        }

        // Build dynamic update query
        const updates = [];
        const values = [];
        let valueCounter = 1;

        if (raw_material_name !== undefined && raw_material_name !== '') {
            // Check for duplicate name (excluding current record)
            const duplicateCheck = await pool.query(
                'SELECT raw_material_id FROM supplier_raw_materials WHERE supplier_id = $1 AND raw_material_name ILIKE $2 AND raw_material_id != $3',
                [checkResult.rows[0].supplier_id, raw_material_name, id]
            );

            if (duplicateCheck.rows.length > 0) {
                return res.status(409).json({
                    success: false,
                    message: 'Raw material with this name already exists for this supplier'
                });
            }

            updates.push(`raw_material_name = $${valueCounter++}`);
            values.push(raw_material_name);
        }

        if (hsn_code !== undefined) {
            updates.push(`hsn_code = $${valueCounter++}`);
            values.push(hsn_code || null);
        }

        updates.push(`updated_at = CURRENT_TIMESTAMP`);

        if (updates.length === 1) {
            return res.status(400).json({
                success: false,
                message: 'No fields to update'
            });
        }

        const query = `
            UPDATE supplier_raw_materials 
            SET ${updates.join(', ')}
            WHERE raw_material_id = $${valueCounter}
            RETURNING raw_material_id, supplier_id, raw_material_name, 
                      hsn_code, created_at, updated_at
        `;
        values.push(id);

        const result = await pool.query(query, values);

        res.status(200).json({
            success: true,
            message: 'Raw material updated successfully',
            data: result.rows[0]
        });

    } catch (error) {
        console.error('Error updating raw material:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
};

// ============================
// DELETE - Delete raw material
// ============================
export const deleteRawMaterial = async (req, res) => {
    try {
        const { id } = req.params;

        // Check if raw material exists
        const checkQuery = 'SELECT raw_material_id FROM supplier_raw_materials WHERE raw_material_id = $1';
        const checkResult = await pool.query(checkQuery, [id]);

        if (checkResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Raw material not found'
            });
        }

        const query = 'DELETE FROM supplier_raw_materials WHERE raw_material_id = $1 RETURNING raw_material_id';
        const result = await pool.query(query, [id]);

        res.status(200).json({
            success: true,
            message: 'Raw material deleted successfully',
            data: { raw_material_id: result.rows[0]?.raw_material_id }
        });

    } catch (error) {
        console.error('Error deleting raw material:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
};

// ============================
// DELETE - Delete all raw materials for a supplier
// ============================
export const deleteAllRawMaterialsBySupplier = async (req, res) => {
    try {
        const { supplier_id } = req.params;

        // Check if supplier exists
        const checkSupplier = await pool.query(
            'SELECT supplier_id FROM suppliers_master WHERE supplier_id = $1',
            [supplier_id]
        );

        if (checkSupplier.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Supplier not found'
            });
        }

        const query = 'DELETE FROM supplier_raw_materials WHERE supplier_id = $1 RETURNING raw_material_id';
        const result = await pool.query(query, [supplier_id]);

        res.status(200).json({
            success: true,
            message: `${result.rows.length} raw materials deleted successfully`,
            data: {
                supplier_id: parseInt(supplier_id),
                deleted_count: result.rows.length,
                deleted_ids: result.rows.map(row => row.raw_material_id)
            }
        });

    } catch (error) {
        console.error('Error deleting raw materials:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
};

// ============================
// READ - Search raw materials
// ============================
export const searchRawMaterials = async (req, res) => {
    try {
        const { search, supplier_id } = req.query;
        
        if (!search) {
            return res.status(400).json({
                success: false,
                message: 'Search term is required'
            });
        }

        let query = `
            SELECT 
                srm.raw_material_id, 
                srm.supplier_id, 
                srm.raw_material_name, 
                srm.hsn_code,
                srm.created_at, 
                srm.updated_at,
                sm.supplier_name
            FROM supplier_raw_materials srm
            LEFT JOIN suppliers_master sm ON srm.supplier_id = sm.supplier_id
            WHERE 
                srm.raw_material_name ILIKE $1 OR
                srm.hsn_code ILIKE $1
        `;
        
        let values = [`%${search}%`];
        let paramCounter = 2;

        if (supplier_id) {
            query += ` AND srm.supplier_id = $${paramCounter}`;
            values.push(supplier_id);
            paramCounter++;
        }

        query += ` ORDER BY srm.raw_material_name LIMIT 50`;

        const result = await pool.query(query, values);

        res.status(200).json({
            success: true,
            message: 'Raw materials searched successfully',
            data: result.rows,
            count: result.rows.length
        });

    } catch (error) {
        console.error('Error searching raw materials:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
};

// ============================
// READ - Get raw material count by supplier
// ============================
export const getRawMaterialCountBySupplier = async (req, res) => {
    try {
        const { supplier_id } = req.params;

        const query = `
            SELECT 
                s.supplier_id,
                s.supplier_name,
                COUNT(srm.raw_material_id) as raw_material_count
            FROM suppliers_master s
            LEFT JOIN supplier_raw_materials srm ON s.supplier_id = srm.supplier_id
            WHERE s.supplier_id = $1
            GROUP BY s.supplier_id, s.supplier_name
        `;

        const result = await pool.query(query, [supplier_id]);

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Supplier not found'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Raw material count retrieved successfully',
            data: result.rows[0]
        });

    } catch (error) {
        console.error('Error getting raw material count:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
};