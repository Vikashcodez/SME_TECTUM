import pool from '../../config/database.js'; 

// ============ DISPLAY FUNCTIONS ============

// Get all raw materials
export const getAllRawMaterials = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT raw_material_id, raw_material_name, hsn_code, 
                    created_at, updated_at 
             FROM raw_materials_master 
             ORDER BY raw_material_id DESC`
        );
        
        res.status(200).json({
            success: true,
            data: result.rows,
            count: result.rows.length
        });
    } catch (error) {
        console.error('Error fetching raw materials:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch raw materials',
            error: error.message
        });
    }
};

// Get a single raw material by ID
export const getRawMaterialById = async (req, res) => {
    try {
        const { id } = req.params;
        
        const result = await pool.query(
            `SELECT raw_material_id, raw_material_name, hsn_code, 
                    created_at, updated_at 
             FROM raw_materials_master 
             WHERE raw_material_id = $1`,
            [id]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Raw material not found'
            });
        }
        
        res.status(200).json({
            success: true,
            data: result.rows[0]
        });
    } catch (error) {
        console.error('Error fetching raw material:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch raw material',
            error: error.message
        });
    }
};

// Search raw materials by name
export const searchRawMaterials = async (req, res) => {
    try {
        const { searchTerm } = req.query;
        
        if (!searchTerm) {
            return getAllRawMaterials(req, res);
        }
        
        const result = await pool.query(
            `SELECT raw_material_id, raw_material_name, hsn_code, 
                    created_at, updated_at 
             FROM raw_materials_master 
             WHERE raw_material_name ILIKE $1
             ORDER BY raw_material_name`,
            [`%${searchTerm}%`]
        );
        
        res.status(200).json({
            success: true,
            data: result.rows,
            count: result.rows.length,
            searchTerm
        });
    } catch (error) {
        console.error('Error searching raw materials:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to search raw materials',
            error: error.message
        });
    }
};

// ============ CREATE FUNCTION ============

export const createRawMaterial = async (req, res) => {
    try {
        const { 
            raw_material_name, 
            hsn_code, 
            company_id,
            minimum_stock_level = 0 
        } = req.body;
        
        // Validation
        if (!raw_material_name) {
            return res.status(400).json({
                success: false,
                message: 'Raw material name is required'
            });
        }

        if (!company_id) {
            return res.status(400).json({
                success: false,
                message: 'Company ID is required'
            });
        }
        
        // Check if raw material already exists
        const checkExist = await pool.query(
            `SELECT raw_material_id FROM raw_materials_master 
             WHERE raw_material_name ILIKE $1`,
            [raw_material_name]
        );
        
        if (checkExist.rows.length > 0) {
            return res.status(409).json({
                success: false,
                message: 'Raw material already exists'
            });
        }
        
        // Check if company exists
        const companyCheck = await pool.query(
            `SELECT company_id FROM company WHERE company_id = $1`,
            [company_id]
        );
        
        if (companyCheck.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Company not found'
            });
        }
        
        // Begin transaction
        await pool.query('BEGIN');
        
        try {
            // Insert into raw_materials_master
            const materialResult = await pool.query(
                `INSERT INTO raw_materials_master (raw_material_name, hsn_code)
                 VALUES ($1, $2)
                 RETURNING raw_material_id, raw_material_name, hsn_code, 
                           created_at, updated_at`,
                [raw_material_name, hsn_code || null]
            );
            
            const materialData = materialResult.rows[0];
            
            // Insert into raw_material_inventory
            const inventoryResult = await pool.query(
                `INSERT INTO raw_material_inventory 
                 (company_id, material_id, raw_material_name, hsn_code, 
                  stock_quantity, minimum_stock_level)
                 VALUES ($1, $2, $3, $4, $5, $6)
                 RETURNING inventory_id, company_id, material_id, 
                           raw_material_name, hsn_code, stock_quantity, 
                           minimum_stock_level, created_at, updated_at`,
                [
                    company_id, 
                    materialData.raw_material_id, 
                    materialData.raw_material_name, 
                    materialData.hsn_code,
                    0, // stock_quantity default 0
                    minimum_stock_level || 0
                ]
            );
            
            // Commit transaction
            await pool.query('COMMIT');
            
            res.status(201).json({
                success: true,
                message: 'Raw material created successfully with inventory',
                data: {
                    material: materialData,
                    inventory: inventoryResult.rows[0]
                }
            });
            
        } catch (error) {
            // Rollback transaction on error
            await pool.query('ROLLBACK');
            throw error;
        }
        
    } catch (error) {
        console.error('Error creating raw material:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create raw material',
            error: error.message
        });
    }
};

// ============ EDIT (UPDATE) FUNCTION ============

export const updateRawMaterial = async (req, res) => {
    try {
        const { id } = req.params;
        const { raw_material_name, hsn_code } = req.body;
        
        // Check if raw material exists
        const checkExist = await pool.query(
            `SELECT raw_material_id FROM raw_materials_master 
             WHERE raw_material_id = $1`,
            [id]
        );
        
        if (checkExist.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Raw material not found'
            });
        }
        
        // Check if another raw material has the same name
        if (raw_material_name) {
            const duplicateCheck = await pool.query(
                `SELECT raw_material_id FROM raw_materials_master 
                 WHERE raw_material_name ILIKE $1 AND raw_material_id != $2`,
                [raw_material_name, id]
            );
            
            if (duplicateCheck.rows.length > 0) {
                return res.status(409).json({
                    success: false,
                    message: 'Another raw material with this name already exists'
                });
            }
        }
        
        // Build update query dynamically
        const updates = [];
        const values = [];
        let paramCount = 1;
        
        if (raw_material_name) {
            updates.push(`raw_material_name = $${paramCount}`);
            values.push(raw_material_name);
            paramCount++;
        }
        
        if (hsn_code !== undefined) {
            updates.push(`hsn_code = $${paramCount}`);
            values.push(hsn_code || null);
            paramCount++;
        }
        
        // Always update updated_at
        updates.push(`updated_at = CURRENT_TIMESTAMP`);
        
        if (updates.length === 1) { // Only updated_at was added
            return res.status(400).json({
                success: false,
                message: 'No fields to update'
            });
        }
        
        values.push(id);
        
        const query = `
            UPDATE raw_materials_master 
            SET ${updates.join(', ')}
            WHERE raw_material_id = $${paramCount}
            RETURNING raw_material_id, raw_material_name, hsn_code, 
                      created_at, updated_at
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
            message: 'Failed to update raw material',
            error: error.message
        });
    }
};

// ============ DELETE FUNCTION ============

export const deleteRawMaterial = async (req, res) => {
    try {
        const { id } = req.params;
        
        // Check if raw material exists
        const checkExist = await pool.query(
            `SELECT raw_material_id FROM raw_materials_master 
             WHERE raw_material_id = $1`,
            [id]
        );
        
        if (checkExist.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Raw material not found'
            });
        }
        
        // Delete the raw material
        await pool.query(
            `DELETE FROM raw_materials_master WHERE raw_material_id = $1`,
            [id]
        );
        
        res.status(200).json({
            success: true,
            message: 'Raw material deleted successfully'
        });
    } catch (error) {
        console.error('Error deleting raw material:', error);
        
        // Check for foreign key constraint violation
        if (error.code === '23503') {
            return res.status(409).json({
                success: false,
                message: 'Cannot delete raw material as it is referenced in other tables',
                error: error.message
            });
        }
        
        res.status(500).json({
            success: false,
            message: 'Failed to delete raw material',
            error: error.message
        });
    }
};

// ============ BULK DELETE FUNCTION ============

export const bulkDeleteRawMaterials = async (req, res) => {
    try {
        const { ids } = req.body;
        
        if (!ids || !Array.isArray(ids) || ids.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Please provide an array of IDs to delete'
            });
        }
        
        // Create placeholders for the query
        const placeholders = ids.map((_, index) => `$${index + 1}`).join(', ');
        
        const result = await pool.query(
            `DELETE FROM raw_materials_master 
             WHERE raw_material_id IN (${placeholders})
             RETURNING raw_material_id`,
            ids
        );
        
        res.status(200).json({
            success: true,
            message: `${result.rows.length} raw materials deleted successfully`,
            deletedCount: result.rows.length,
            deletedIds: result.rows.map(row => row.raw_material_id)
        });
    } catch (error) {
        console.error('Error bulk deleting raw materials:', error);
        
        if (error.code === '23503') {
            return res.status(409).json({
                success: false,
                message: 'Some raw materials cannot be deleted as they are referenced in other tables',
                error: error.message
            });
        }
        
        res.status(500).json({
            success: false,
            message: 'Failed to bulk delete raw materials',
            error: error.message
        });
    }
};