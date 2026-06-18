import pool from '../config/database.js'; 

// ============== CREATE ==============
export const createRawMaterial = async (req, res) => {
    try {
        const { company_id, raw_material_name, hsn_code } = req.body;

        // Validation
        if (!company_id) {
            return res.status(400).json({
                success: false,
                message: 'Company ID is required'
            });
        }

        if (!raw_material_name || raw_material_name.trim() === '') {
            return res.status(400).json({
                success: false,
                message: 'Raw material name is required'
            });
        }

        // Check if company exists
        const companyCheck = await pool.query(
            'SELECT company_id FROM company WHERE company_id = $1',
            [company_id]
        );

        if (companyCheck.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Company not found'
            });
        }

        // Check for duplicate raw material name in the same company
        const duplicateCheck = await pool.query(
            'SELECT inventory_id FROM raw_material_inventory WHERE company_id = $1 AND raw_material_name ILIKE $2',
            [company_id, raw_material_name.trim()]
        );

        if (duplicateCheck.rows.length > 0) {
            return res.status(409).json({
                success: false,
                message: 'Raw material with this name already exists for this company'
            });
        }

        // Insert raw material (stock_quantity is NOT included - defaults to 0)
        const query = `
            INSERT INTO raw_material_inventory (
                company_id, 
                raw_material_name, 
                hsn_code
            ) VALUES ($1, $2, $3)
            RETURNING *
        `;

        const values = [
            company_id,
            raw_material_name.trim(),
            hsn_code || null
        ];

        const result = await pool.query(query, values);

        res.status(201).json({
            success: true,
            message: 'Raw material created successfully',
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

// ============== ADD STOCK ==============
export const addStock = async (req, res) => {
    try {
        const { inventory_id, stock_quantity, operation = 'add' } = req.body;

        // Validation
        if (!inventory_id) {
            return res.status(400).json({
                success: false,
                message: 'Inventory ID is required'
            });
        }

        if (stock_quantity === undefined || stock_quantity === null) {
            return res.status(400).json({
                success: false,
                message: 'Stock quantity is required'
            });
        }

        if (isNaN(stock_quantity) || stock_quantity <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Stock quantity must be a positive number'
            });
        }

        // Check if raw material exists
        const checkQuery = `
            SELECT inventory_id, stock_quantity 
            FROM raw_material_inventory 
            WHERE inventory_id = $1
        `;
        const checkResult = await pool.query(checkQuery, [inventory_id]);

        if (checkResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Raw material not found'
            });
        }

        const currentStock = parseFloat(checkResult.rows[0].stock_quantity) || 0;
        const addQuantity = parseFloat(stock_quantity);
        
        let newStock;
        let operationType;

        if (operation === 'add') {
            newStock = currentStock + addQuantity;
            operationType = 'added';
        } else if (operation === 'subtract' || operation === 'remove') {
            if (currentStock < addQuantity) {
                return res.status(400).json({
                    success: false,
                    message: `Insufficient stock. Current stock: ${currentStock}, Requested to remove: ${addQuantity}`
                });
            }
            newStock = currentStock - addQuantity;
            operationType = 'subtracted';
        } else {
            return res.status(400).json({
                success: false,
                message: 'Invalid operation. Use "add" or "subtract"'
            });
        }

        // Update stock
        const updateQuery = `
            UPDATE raw_material_inventory 
            SET stock_quantity = $1, updated_at = CURRENT_TIMESTAMP
            WHERE inventory_id = $2
            RETURNING *
        `;

        const updateResult = await pool.query(updateQuery, [newStock, inventory_id]);

        res.status(200).json({
            success: true,
            message: `Stock ${operationType} successfully`,
            data: {
                inventory_id: inventory_id,
                previous_stock: currentStock,
                quantity_added: addQuantity,
                current_stock: newStock,
                raw_material: updateResult.rows[0]
            }
        });

    } catch (error) {
        console.error('Error adding stock:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
};

// ============== EDIT / UPDATE ==============
export const updateRawMaterial = async (req, res) => {
    try {
        const { inventory_id } = req.params;
        const { raw_material_name, hsn_code } = req.body;

        if (!inventory_id) {
            return res.status(400).json({
                success: false,
                message: 'Inventory ID is required'
            });
        }

        // Check if raw material exists
        const checkQuery = 'SELECT * FROM raw_material_inventory WHERE inventory_id = $1';
        const checkResult = await pool.query(checkQuery, [inventory_id]);

        if (checkResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Raw material not found'
            });
        }

        // Build update query dynamically
        const updates = [];
        const values = [];
        let paramIndex = 1;

        if (raw_material_name && raw_material_name.trim() !== '') {
            // Check for duplicate name (excluding current record)
            const duplicateCheck = await pool.query(
                'SELECT inventory_id FROM raw_material_inventory WHERE company_id = $1 AND raw_material_name ILIKE $2 AND inventory_id != $3',
                [checkResult.rows[0].company_id, raw_material_name.trim(), inventory_id]
            );

            if (duplicateCheck.rows.length > 0) {
                return res.status(409).json({
                    success: false,
                    message: 'Raw material with this name already exists for this company'
                });
            }

            updates.push(`raw_material_name = $${paramIndex}`);
            values.push(raw_material_name.trim());
            paramIndex++;
        }

        if (hsn_code !== undefined) {
            updates.push(`hsn_code = $${paramIndex}`);
            values.push(hsn_code || null);
            paramIndex++;
        }

        if (updates.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'At least one field to update is required'
            });
        }

        // Always update updated_at
        updates.push(`updated_at = CURRENT_TIMESTAMP`);

        values.push(inventory_id);
        const query = `
            UPDATE raw_material_inventory 
            SET ${updates.join(', ')}
            WHERE inventory_id = $${paramIndex}
            RETURNING *
        `;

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

// ============== DELETE ==============
export const deleteRawMaterial = async (req, res) => {
    try {
        const { inventory_id } = req.params;

        if (!inventory_id) {
            return res.status(400).json({
                success: false,
                message: 'Inventory ID is required'
            });
        }

        // Check if raw material exists
        const checkQuery = 'SELECT * FROM raw_material_inventory WHERE inventory_id = $1';
        const checkResult = await pool.query(checkQuery, [inventory_id]);

        if (checkResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Raw material not found'
            });
        }

        // Check if raw material is being used in supplier_raw_materials
        const usageCheck = await pool.query(
            'SELECT raw_material_id FROM supplier_raw_materials WHERE raw_material_id = $1 LIMIT 1',
            [inventory_id]
        );

        if (usageCheck.rows.length > 0) {
            return res.status(409).json({
                success: false,
                message: 'Cannot delete raw material as it is linked to one or more suppliers'
            });
        }

        // Check if raw material is being used in supplier_raw_material_transactions
        const transactionCheck = await pool.query(
            'SELECT transaction_id FROM supplier_raw_material_transactions WHERE raw_material_id = $1 LIMIT 1',
            [inventory_id]
        );

        if (transactionCheck.rows.length > 0) {
            return res.status(409).json({
                success: false,
                message: 'Cannot delete raw material as it has transaction history'
            });
        }

        // Delete raw material
        const deleteQuery = 'DELETE FROM raw_material_inventory WHERE inventory_id = $1 RETURNING *';
        const result = await pool.query(deleteQuery, [inventory_id]);

        res.status(200).json({
            success: true,
            message: 'Raw material deleted successfully',
            data: result.rows[0]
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

// ============== DISPLAY / GET ALL ==============
export const getAllRawMaterials = async (req, res) => {
    try {
        const { company_id, search, page = 1, limit = 50 } = req.query;

        let query = `
            SELECT 
                inventory_id,
                company_id,
                raw_material_name,
                hsn_code,
                stock_quantity,
                created_at,
                updated_at
            FROM raw_material_inventory
            WHERE 1=1
        `;

        const values = [];
        let paramIndex = 1;

        if (company_id) {
            query += ` AND company_id = $${paramIndex}`;
            values.push(company_id);
            paramIndex++;
        }

        if (search && search.trim() !== '') {
            query += ` AND raw_material_name ILIKE $${paramIndex}`;
            values.push(`%${search.trim()}%`);
            paramIndex++;
        }

        // Get total count for pagination
        const countQuery = query.replace(
            'SELECT inventory_id, company_id, raw_material_name, hsn_code, stock_quantity, created_at, updated_at',
            'SELECT COUNT(*) as total'
        );
        
        const countResult = await pool.query(countQuery, values);
        const totalRecords = parseInt(countResult.rows[0].total);

        // Apply ordering and pagination
        query += ` ORDER BY raw_material_name ASC`;

        if (limit) {
            const offset = (parseInt(page) - 1) * parseInt(limit);
            query += ` LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
            values.push(parseInt(limit), offset);
        }

        const result = await pool.query(query, values);

        res.status(200).json({
            success: true,
            message: 'Raw materials retrieved successfully',
            data: {
                raw_materials: result.rows,
                pagination: {
                    current_page: parseInt(page),
                    total_records: totalRecords,
                    total_pages: Math.ceil(totalRecords / parseInt(limit)),
                    records_per_page: parseInt(limit)
                }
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

// ============== GET SINGLE RAW MATERIAL ==============
export const getRawMaterialById = async (req, res) => {
    try {
        const { inventory_id } = req.params;

        if (!inventory_id) {
            return res.status(400).json({
                success: false,
                message: 'Inventory ID is required'
            });
        }

        const query = `
            SELECT 
                inventory_id,
                company_id,
                raw_material_name,
                hsn_code,
                stock_quantity,
                created_at,
                updated_at
            FROM raw_material_inventory
            WHERE inventory_id = $1
        `;

        const result = await pool.query(query, [inventory_id]);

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

// ============== GET STOCK HISTORY (Optional) ==============
export const getStockHistory = async (req, res) => {
    try {
        const { inventory_id } = req.params;
        const { limit = 50, page = 1 } = req.query;

        if (!inventory_id) {
            return res.status(400).json({
                success: false,
                message: 'Inventory ID is required'
            });
        }

        // Check if raw material exists
        const checkQuery = 'SELECT raw_material_name FROM raw_material_inventory WHERE inventory_id = $1';
        const checkResult = await pool.query(checkQuery, [inventory_id]);

        if (checkResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Raw material not found'
            });
        }

        // Note: This assumes you have a stock_history table
        // If not, you can return the current stock only
        const stockQuery = `
            SELECT 
                inventory_id,
                stock_quantity,
                updated_at as last_updated
            FROM raw_material_inventory
            WHERE inventory_id = $1
        `;

        const result = await pool.query(stockQuery, [inventory_id]);

        res.status(200).json({
            success: true,
            message: 'Stock information retrieved successfully',
            data: {
                raw_material_name: checkResult.rows[0].raw_material_name,
                current_stock: result.rows[0].stock_quantity,
                last_updated: result.rows[0].last_updated
            }
        });

    } catch (error) {
        console.error('Error fetching stock history:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
};

// ============== BULK STOCK UPDATE ==============
export const bulkUpdateStock = async (req, res) => {
    const client = await pool.connect();
    
    try {
        const { updates } = req.body; // Array of { inventory_id, stock_quantity, operation }

        if (!updates || !Array.isArray(updates) || updates.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Updates array is required and must not be empty'
            });
        }

        await client.query('BEGIN');

        const results = [];
        const errors = [];

        for (const update of updates) {
            try {
                const { inventory_id, stock_quantity, operation = 'add' } = update;

                if (!inventory_id) {
                    errors.push({ error: 'Inventory ID is required', update });
                    continue;
                }

                if (stock_quantity === undefined || stock_quantity === null || stock_quantity <= 0) {
                    errors.push({ error: 'Invalid stock quantity', update });
                    continue;
                }

                // Get current stock
                const checkQuery = 'SELECT stock_quantity FROM raw_material_inventory WHERE inventory_id = $1';
                const checkResult = await client.query(checkQuery, [inventory_id]);

                if (checkResult.rows.length === 0) {
                    errors.push({ error: 'Raw material not found', update });
                    continue;
                }

                const currentStock = parseFloat(checkResult.rows[0].stock_quantity) || 0;
                const addQuantity = parseFloat(stock_quantity);
                let newStock;

                if (operation === 'add') {
                    newStock = currentStock + addQuantity;
                } else if (operation === 'subtract' || operation === 'remove') {
                    if (currentStock < addQuantity) {
                        errors.push({ 
                            error: `Insufficient stock. Current: ${currentStock}, Requested: ${addQuantity}`,
                            update 
                        });
                        continue;
                    }
                    newStock = currentStock - addQuantity;
                } else {
                    errors.push({ error: 'Invalid operation. Use "add" or "subtract"', update });
                    continue;
                }

                // Update stock
                const updateQuery = `
                    UPDATE raw_material_inventory 
                    SET stock_quantity = $1, updated_at = CURRENT_TIMESTAMP
                    WHERE inventory_id = $2
                    RETURNING *
                `;

                const updateResult = await client.query(updateQuery, [newStock, inventory_id]);
                results.push({
                    inventory_id,
                    previous_stock: currentStock,
                    new_stock: newStock,
                    operation,
                    raw_material: updateResult.rows[0]
                });

            } catch (error) {
                errors.push({ error: error.message, update });
            }
        }

        await client.query('COMMIT');

        res.status(200).json({
            success: true,
            message: `Stock updated successfully. ${results.length} successful, ${errors.length} failed`,
            data: {
                successful: results,
                failed: errors
            }
        });

    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Error in bulk stock update:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    } finally {
        client.release();
    }
};