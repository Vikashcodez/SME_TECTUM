import pool from '../../config/database.js';

// ============ DISPLAY ALL INVENTORY ============

/**
 * Get all raw material inventory with joined data
 * Displays inventory records with material and company details
 */
export const getAllInventory = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT 
                rmi.inventory_id,
                rmi.company_id,
                rmi.material_id,
                rmi.raw_material_name,
                rmi.hsn_code,
                rmi.stock_quantity,
                rmi.minimum_stock_level,
                rmi.created_at,
                rmi.updated_at,
                c.company_name AS company_name,
                c.company_code AS company_code
             FROM raw_material_inventory rmi
             LEFT JOIN company c ON rmi.company_id = c.company_id
             ORDER BY rmi.inventory_id DESC`
        );
        
        res.status(200).json({
            success: true,
            data: result.rows,
            count: result.rows.length,
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('Error fetching inventory:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch inventory',
            error: error.message
        });
    }
};

// ============ DISPLAY BY COMPANY ID ============

/**
 * Get inventory by company ID
 * Displays all inventory records for a specific company
 */
export const getInventoryByCompany = async (req, res) => {
    try {
        const { companyId } = req.params;
        
        // Validate company ID
        if (!companyId || isNaN(companyId)) {
            return res.status(400).json({
                success: false,
                message: 'Valid company ID is required'
            });
        }
        
        // Check if company exists
        const companyCheck = await pool.query(
            `SELECT company_id, company_name FROM company WHERE company_id = $1`,
            [companyId]
        );
        
        if (companyCheck.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Company not found'
            });
        }
        
        // Get inventory by company
        const result = await pool.query(
            `SELECT 
                rmi.inventory_id,
                rmi.company_id,
                rmi.material_id,
                rmi.raw_material_name,
                rmi.hsn_code,
                rmi.stock_quantity,
                rmi.minimum_stock_level,
                rmi.created_at,
                rmi.updated_at,
                rmm.raw_material_id AS master_material_id,
                rmm.created_at AS material_created_at,
                rmm.updated_at AS material_updated_at,
                c.company_name,
                c.company_code,
                c.company_email
             FROM raw_material_inventory rmi
             LEFT JOIN raw_materials_master rmm ON rmi.material_id = rmm.raw_material_id
             LEFT JOIN company c ON rmi.company_id = c.company_id
             WHERE rmi.company_id = $1
             ORDER BY rmi.raw_material_name ASC`,
            [companyId]
        );
        
        // Calculate summary statistics
        const totalItems = result.rows.length;
        const totalStock = result.rows.reduce((sum, item) => sum + parseFloat(item.stock_quantity || 0), 0);
        const lowStockItems = result.rows.filter(item => 
            parseFloat(item.stock_quantity) <= parseFloat(item.minimum_stock_level)
        ).length;
        
        res.status(200).json({
            success: true,
            data: {
                company: companyCheck.rows[0],
                inventory: result.rows,
                summary: {
                    total_items: totalItems,
                    total_stock_quantity: totalStock,
                    low_stock_items: lowStockItems
                }
            },
            count: result.rows.length,
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('Error fetching inventory by company:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch inventory for company',
            error: error.message
        });
    }
};

// ============ DISPLAY BY MATERIAL ID (Optional) ============

/**
 * Get inventory by material ID
 * Displays inventory record for a specific material
 */
export const getInventoryByMaterial = async (req, res) => {
    try {
        const { materialId } = req.params;
        
        if (!materialId || isNaN(materialId)) {
            return res.status(400).json({
                success: false,
                message: 'Valid material ID is required'
            });
        }
        
        const result = await pool.query(
            `SELECT 
                rmi.inventory_id,
                rmi.company_id,
                rmi.material_id,
                rmi.raw_material_name,
                rmi.hsn_code,
                rmi.stock_quantity,
                rmi.minimum_stock_level,
                rmi.created_at,
                rmi.updated_at,
                c.company_name,
                c.company_code
             FROM raw_material_inventory rmi
             LEFT JOIN company c ON rmi.company_id = c.company_id
             WHERE rmi.material_id = $1`,
            [materialId]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'No inventory found for this material'
            });
        }
        
        res.status(200).json({
            success: true,
            data: result.rows,
            count: result.rows.length,
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('Error fetching inventory by material:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch inventory for material',
            error: error.message
        });
    }
};

// ============ GET INVENTORY SUMMARY ============

/**
 * Get inventory summary across all companies
 * Provides aggregate statistics
 */
export const getInventorySummary = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT 
                COUNT(*) AS total_items,
                SUM(stock_quantity) AS total_stock,
                AVG(stock_quantity) AS average_stock,
                COUNT(DISTINCT company_id) AS total_companies,
                COUNT(DISTINCT material_id) AS total_materials,
                SUM(CASE WHEN stock_quantity <= minimum_stock_level THEN 1 ELSE 0 END) AS low_stock_items,
                SUM(CASE WHEN stock_quantity = 0 THEN 1 ELSE 0 END) AS out_of_stock_items
             FROM raw_material_inventory`
        );
        
        res.status(200).json({
            success: true,
            data: {
                summary: result.rows[0],
                timestamp: new Date().toISOString()
            }
        });
    } catch (error) {
        console.error('Error fetching inventory summary:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch inventory summary',
            error: error.message
        });
    }
};

// ============ GET INVENTORY WITH FILTERS ============

/**
 * Get inventory with optional filters (company, material, stock status)
 * Advanced filtering for inventory management
 */
export const getFilteredInventory = async (req, res) => {
    try {
        const { 
            company_id, 
            material_id, 
            stock_status, 
            search_term 
        } = req.query;
        
        let query = `
            SELECT 
                rmi.inventory_id,
                rmi.company_id,
                rmi.material_id,
                rmi.raw_material_name,
                rmi.hsn_code,
                rmi.stock_quantity,
                rmi.minimum_stock_level,
                rmi.created_at,
                rmi.updated_at,
                c.company_name,
                c.company_code
            FROM raw_material_inventory rmi
            LEFT JOIN company c ON rmi.company_id = c.company_id
            WHERE 1=1
        `;
        
        const params = [];
        let paramCount = 1;
        
        // Filter by company
        if (company_id) {
            query += ` AND rmi.company_id = $${paramCount}`;
            params.push(company_id);
            paramCount++;
        }
        
        // Filter by material
        if (material_id) {
            query += ` AND rmi.material_id = $${paramCount}`;
            params.push(material_id);
            paramCount++;
        }
        
        // Filter by stock status
        if (stock_status === 'low') {
            query += ` AND rmi.stock_quantity <= rmi.minimum_stock_level`;
        } else if (stock_status === 'out_of_stock') {
            query += ` AND rmi.stock_quantity = 0`;
        } else if (stock_status === 'in_stock') {
            query += ` AND rmi.stock_quantity > 0`;
        }
        
        // Search by material name or HSN code
        if (search_term) {
            query += ` AND (rmi.raw_material_name ILIKE $${paramCount} OR rmi.hsn_code ILIKE $${paramCount})`;
            params.push(`%${search_term}%`);
            paramCount++;
        }
        
        query += ` ORDER BY rmi.raw_material_name ASC`;
        
        const result = await pool.query(query, params);
        
        res.status(200).json({
            success: true,
            data: result.rows,
            count: result.rows.length,
            filters: { company_id, material_id, stock_status, search_term },
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('Error fetching filtered inventory:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch filtered inventory',
            error: error.message
        });
    }
};