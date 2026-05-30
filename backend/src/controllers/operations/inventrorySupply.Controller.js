import pool from '../../config/database.js'; 

// Helper function to update timestamp
const updateTimestamp = async (inventoryEntryId) => {
  await pool.query(
    'UPDATE inventory_supply_entries SET updated_at = CURRENT_TIMESTAMP WHERE inventory_entry_id = $1',
    [inventoryEntryId]
  );
};

// Helper function to calculate closing stock
const calculateClosingStock = (openingStock, used, received = 0) => {
  // Formula: Closing Stock = Opening Stock - Used + Received
  // Note: Raw material closing stock uses opening_stock - used
  // For other items, you might add received quantity
  return parseFloat((openingStock - used + received).toFixed(2));
};

// Helper function to format numbers
const formatNumber = (value)  => {
  return parseFloat(value).toFixed(2);
};

// Create a new inventory supply entry
export const createInventoryEntry = async (req, res) => {
  try {
    const {
      company_id,
      entry_month,
      entry_year,
      raw_material_opening_stock,
      raw_material_used,
      raw_material_closing_stock,
      wip_opening_stock,
      wip_closing_stock,
      finished_goods_opening_stock,
      finished_goods_closing_stock,
      stockout_incidents,
      raw_material_lead_time_days,
      created_by,
      craeted_by
    } = req.body;

    // Validate required fields
    if (!company_id || !entry_month || !entry_year) {
      return res.status(400).json({
        success: false,
        message: 'Company ID, entry month, and entry year are required fields'
      });
    }

    // Auto-calculate raw material closing stock if not provided
    let finalRawMaterialClosingStock = raw_material_closing_stock;
    if (raw_material_closing_stock === undefined || raw_material_closing_stock === null) {
      finalRawMaterialClosingStock = calculateClosingStock(
        raw_material_opening_stock || 0,
        raw_material_used || 0,
        0
      );
    }

    // Check if entry already exists for the same company, month, and year
    const checkQuery = `
      SELECT inventory_entry_id FROM inventory_supply_entries 
      WHERE company_id = $1 AND entry_month = $2 AND entry_year = $3
    `;
    const checkResult = await pool.query(checkQuery, [company_id, entry_month, entry_year]);

    if (checkResult.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Inventory entry already exists for this company in the specified month and year'
      });
    }

    const query = `
      INSERT INTO inventory_supply_entries (
        company_id, entry_month, entry_year,
        raw_material_opening_stock, raw_material_used, raw_material_closing_stock,
        wip_opening_stock, wip_closing_stock,
        finished_goods_opening_stock, finished_goods_closing_stock,
        stockout_incidents, raw_material_lead_time_days,
        craeted_by
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
      RETURNING *
    `;

    const values = [
      company_id,
      entry_month,
      entry_year,
      raw_material_opening_stock || 0,
      raw_material_used || 0,
      finalRawMaterialClosingStock,
      wip_opening_stock || 0,
      wip_closing_stock || 0,
      finished_goods_opening_stock || 0,
      finished_goods_closing_stock || 0,
      stockout_incidents || 0,
      raw_material_lead_time_days || 0,
      created_by ?? craeted_by ?? null
    ];

    const result = await pool.query(query, values);

    res.status(201).json({
      success: true,
      message: 'Inventory entry created successfully',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error creating inventory entry:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Edit/Update an inventory entry
export const updateInventoryEntry = async (req, res) => {
  try {
    const { inventory_entry_id } = req.params;
    const {
      company_id,
      entry_month,
      entry_year,
      raw_material_opening_stock,
      raw_material_used,
      raw_material_closing_stock,
      wip_opening_stock,
      wip_closing_stock,
      finished_goods_opening_stock,
      finished_goods_closing_stock,
      stockout_incidents,
      raw_material_lead_time_days,
      created_by,
      craeted_by
    } = req.body;

    // Check if entry exists
    const checkQuery = 'SELECT * FROM inventory_supply_entries WHERE inventory_entry_id = $1';
    const checkResult = await pool.query(checkQuery, [inventory_entry_id]);

    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Inventory entry not found'
      });
    }

    const existingEntry = checkResult.rows[0];

    // Auto-calculate raw material closing stock if needed
    let finalRawMaterialClosingStock = raw_material_closing_stock;
    if (raw_material_closing_stock === undefined || raw_material_closing_stock === null) {
      const newOpeningStock = raw_material_opening_stock !== undefined ? raw_material_opening_stock : existingEntry.raw_material_opening_stock;
      const newUsed = raw_material_used !== undefined ? raw_material_used : existingEntry.raw_material_used;
      finalRawMaterialClosingStock = calculateClosingStock(newOpeningStock, newUsed, 0);
    }

    // Check for duplicate entry (excluding current entry)
    if (company_id || entry_month || entry_year) {
      const duplicateQuery = `
        SELECT inventory_entry_id FROM inventory_supply_entries 
        WHERE company_id = COALESCE($1, company_id) 
        AND entry_month = COALESCE($2, entry_month) 
        AND entry_year = COALESCE($3, entry_year)
        AND inventory_entry_id != $4
      `;
      const duplicateResult = await pool.query(duplicateQuery, [
        company_id || existingEntry.company_id,
        entry_month || existingEntry.entry_month,
        entry_year || existingEntry.entry_year,
        inventory_entry_id
      ]);

      if (duplicateResult.rows.length > 0) {
        return res.status(409).json({
          success: false,
          message: 'Another inventory entry already exists for this company in the specified month and year'
        });
      }
    }

    const query = `
      UPDATE inventory_supply_entries 
      SET 
        company_id = COALESCE($1, company_id),
        entry_month = COALESCE($2, entry_month),
        entry_year = COALESCE($3, entry_year),
        raw_material_opening_stock = COALESCE($4, raw_material_opening_stock),
        raw_material_used = COALESCE($5, raw_material_used),
        raw_material_closing_stock = $6,
        wip_opening_stock = COALESCE($7, wip_opening_stock),
        wip_closing_stock = COALESCE($8, wip_closing_stock),
        finished_goods_opening_stock = COALESCE($9, finished_goods_opening_stock),
        finished_goods_closing_stock = COALESCE($10, finished_goods_closing_stock),
        stockout_incidents = COALESCE($11, stockout_incidents),
        raw_material_lead_time_days = COALESCE($12, raw_material_lead_time_days),
        craeted_by = COALESCE($13, craeted_by),
        updated_at = CURRENT_TIMESTAMP
      WHERE inventory_entry_id = $14
      RETURNING *
    `;

    const values = [
      company_id || null,
      entry_month || null,
      entry_year || null,
      raw_material_opening_stock !== undefined ? raw_material_opening_stock : null,
      raw_material_used !== undefined ? raw_material_used : null,
      finalRawMaterialClosingStock,
      wip_opening_stock !== undefined ? wip_opening_stock : null,
      wip_closing_stock !== undefined ? wip_closing_stock : null,
      finished_goods_opening_stock !== undefined ? finished_goods_opening_stock : null,
      finished_goods_closing_stock !== undefined ? finished_goods_closing_stock : null,
      stockout_incidents !== undefined ? stockout_incidents : null,
      raw_material_lead_time_days !== undefined ? raw_material_lead_time_days : null,
      created_by ?? craeted_by ?? null,
      inventory_entry_id
    ];

    const result = await pool.query(query, values);
    await updateTimestamp(inventory_entry_id);

    res.status(200).json({
      success: true,
      message: 'Inventory entry updated successfully',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error updating inventory entry:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Delete an inventory entry
export const deleteInventoryEntry = async (req, res) => {
  try {
    const { inventory_entry_id } = req.params;

    // Check if entry exists
    const checkQuery = 'SELECT * FROM inventory_supply_entries WHERE inventory_entry_id = $1';
    const checkResult = await pool.query(checkQuery, [inventory_entry_id]);

    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Inventory entry not found'
      });
    }

    const query = 'DELETE FROM inventory_supply_entries WHERE inventory_entry_id = $1 RETURNING *';
    const result = await pool.query(query, [inventory_entry_id]);

    res.status(200).json({
      success: true,
      message: 'Inventory entry deleted successfully',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error deleting inventory entry:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Display/Get all inventory entries with optional filters
export const getAllInventoryEntries = async (req, res) => {
  try {
    const { company_id, entry_year, entry_month, page = 1, limit = 50 } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT 
        ise.*,
        c.company_name as company_name,
        u.employee_name as created_by_name,
        -- Calculate inventory turnover ratio (Raw Material Used / Average Raw Material Stock)
        CASE 
          WHEN (ise.raw_material_opening_stock + ise.raw_material_closing_stock) / 2 > 0 
          THEN ROUND((ise.raw_material_used / ((ise.raw_material_opening_stock + ise.raw_material_closing_stock) / 2))::numeric, 2)
          ELSE 0
        END as inventory_turnover_ratio,
        -- Calculate stockout risk level
        CASE 
          WHEN ise.stockout_incidents = 0 THEN 'Low Risk'
          WHEN ise.stockout_incidents <= 3 THEN 'Medium Risk'
          ELSE 'High Risk'
        END as stockout_risk_level,
        -- Calculate raw material consumption rate
        CASE 
          WHEN ise.raw_material_used > 0 AND ise.raw_material_opening_stock > 0
          THEN ROUND((ise.raw_material_used / ise.raw_material_opening_stock * 100)::numeric, 2)
          ELSE 0
        END as consumption_rate
      FROM inventory_supply_entries ise
      LEFT JOIN company c ON ise.company_id = c.company_id
      LEFT JOIN users u ON ise.craeted_by = u.user_id
      WHERE 1=1
    `;
    
    const values = [];
    let valueCounter = 1;

    if (company_id) {
      query += ` AND ise.company_id = $${valueCounter}`;
      values.push(company_id);
      valueCounter++;
    }

    if (entry_year) {
      query += ` AND ise.entry_year = $${valueCounter}`;
      values.push(entry_year);
      valueCounter++;
    }

    if (entry_month) {
      query += ` AND ise.entry_month = $${valueCounter}`;
      values.push(entry_month);
      valueCounter++;
    }

    query += ` ORDER BY ise.entry_year DESC, ise.entry_month DESC LIMIT $${valueCounter} OFFSET $${valueCounter + 1}`;
    values.push(limit, offset);

    const result = await pool.query(query, values);

    // Get total count for pagination
    let countQuery = 'SELECT COUNT(*) FROM inventory_supply_entries WHERE 1=1';
    const countValues = [];
    let countCounter = 1;

    if (company_id) {
      countQuery += ` AND company_id = $${countCounter}`;
      countValues.push(company_id);
      countCounter++;
    }

    if (entry_year) {
      countQuery += ` AND entry_year = $${countCounter}`;
      countValues.push(entry_year);
      countCounter++;
    }

    if (entry_month) {
      countQuery += ` AND entry_month = $${countCounter}`;
      countValues.push(entry_month);
      countCounter++;
    }

    const totalCount = await pool.query(countQuery, countValues);

    res.status(200).json({
      success: true,
      data: result.rows,
      pagination: {
        current_page: parseInt(page),
        per_page: parseInt(limit),
        total: parseInt(totalCount.rows[0].count),
        total_pages: Math.ceil(parseInt(totalCount.rows[0].count) / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching inventory entries:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Get single inventory entry by ID
export const getInventoryEntryById = async (req, res) => {
  try {
    const { inventory_entry_id } = req.params;

    const query = `
      SELECT 
        ise.*,
        c.company_name as company_name,
        u.employee_name as created_by_name,
        CASE 
          WHEN (ise.raw_material_opening_stock + ise.raw_material_closing_stock) / 2 > 0 
          THEN ROUND((ise.raw_material_used / ((ise.raw_material_opening_stock + ise.raw_material_closing_stock) / 2))::numeric, 2)
          ELSE 0
        END as inventory_turnover_ratio,
        CASE 
          WHEN ise.stockout_incidents = 0 THEN 'Low Risk'
          WHEN ise.stockout_incidents <= 3 THEN 'Medium Risk'
          ELSE 'High Risk'
        END as stockout_risk_level
      FROM inventory_supply_entries ise
      LEFT JOIN company c ON ise.company_id = c.company_id
      LEFT JOIN users u ON ise.craeted_by = u.user_id
      WHERE ise.inventory_entry_id = $1
    `;

    const result = await pool.query(query, [inventory_entry_id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Inventory entry not found'
      });
    }

    res.status(200).json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error fetching inventory entry:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Get inventory summary statistics
export const getInventorySummary = async (req, res) => {
  try {
    const { company_id, entry_year } = req.query;

    if (!company_id || !entry_year) {
      return res.status(400).json({
        success: false,
        message: 'Company ID and entry year are required'
      });
    }

    const query = `
      SELECT 
        -- Raw Material Stats
        AVG(raw_material_opening_stock) as avg_raw_material_opening,
        AVG(raw_material_closing_stock) as avg_raw_material_closing,
        SUM(raw_material_used) as total_raw_material_used,
        
        -- WIP Stats
        AVG(wip_opening_stock) as avg_wip_opening,
        AVG(wip_closing_stock) as avg_wip_closing,
        
        -- Finished Goods Stats
        AVG(finished_goods_opening_stock) as avg_finished_goods_opening,
        AVG(finished_goods_closing_stock) as avg_finished_goods_closing,
        
        -- Supply Risk Stats
        SUM(stockout_incidents) as total_stockout_incidents,
        AVG(raw_material_lead_time_days) as avg_lead_time_days,
        
        -- Calculate average inventory turnover
        AVG(CASE 
          WHEN (raw_material_opening_stock + raw_material_closing_stock) / 2 > 0 
          THEN raw_material_used / ((raw_material_opening_stock + raw_material_closing_stock) / 2)
          ELSE 0
        END) as avg_inventory_turnover,
        
        COUNT(*) as total_entries
      FROM inventory_supply_entries
      WHERE company_id = $1 AND entry_year = $2
    `;

    const result = await pool.query(query, [company_id, entry_year]);

    res.status(200).json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error fetching inventory summary:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Get inventory trend analysis
export const getInventoryTrend = async (req, res) => {
  try {
    const { company_id, months = 12 } = req.query;

    if (!company_id) {
      return res.status(400).json({
        success: false,
        message: 'Company ID is required'
      });
    }

    const query = `
      SELECT 
        entry_month,
        entry_year,
        TO_CHAR(TO_DATE(entry_month::text, 'MM'), 'Month') as month_name,
        raw_material_opening_stock,
        raw_material_used,
        raw_material_closing_stock,
        wip_opening_stock,
        wip_closing_stock,
        finished_goods_opening_stock,
        finished_goods_closing_stock,
        stockout_incidents,
        raw_material_lead_time_days,
        CASE 
          WHEN (raw_material_opening_stock + raw_material_closing_stock) / 2 > 0 
          THEN ROUND((raw_material_used / ((raw_material_opening_stock + raw_material_closing_stock) / 2))::numeric, 2)
          ELSE 0
        END as inventory_turnover_ratio
      FROM inventory_supply_entries
      WHERE company_id = $1
      ORDER BY entry_year DESC, entry_month DESC
      LIMIT $2
    `;

    const result = await pool.query(query, [company_id, months]);

    res.status(200).json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Error fetching inventory trend:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Bulk create inventory entries
export const bulkCreateInventoryEntries = async (req, res) => {
  try {
    const { entries } = req.body;

    if (!entries || !Array.isArray(entries) || entries.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide an array of inventory entries'
      });
    }

    const results = [];
    const errors = [];

    for (const entry of entries) {
      try {
        const {
          company_id,
          entry_month,
          entry_year,
          raw_material_opening_stock,
          raw_material_used,
          raw_material_closing_stock,
          wip_opening_stock,
          wip_closing_stock,
          finished_goods_opening_stock,
          finished_goods_closing_stock,
          stockout_incidents,
          raw_material_lead_time_days,
          craeted_by
        } = entry;

        // Auto-calculate raw material closing stock if not provided
        let finalRawMaterialClosingStock = raw_material_closing_stock;
        if (raw_material_closing_stock === undefined || raw_material_closing_stock === null) {
          finalRawMaterialClosingStock = calculateClosingStock(
            raw_material_opening_stock || 0,
            raw_material_used || 0,
            0
          );
        }

        const query = `
          INSERT INTO inventory_supply_entries (
            company_id, entry_month, entry_year,
            raw_material_opening_stock, raw_material_used, raw_material_closing_stock,
            wip_opening_stock, wip_closing_stock,
            finished_goods_opening_stock, finished_goods_closing_stock,
            stockout_incidents, raw_material_lead_time_days,
            craeted_by
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
          ON CONFLICT (company_id, entry_month, entry_year) 
          DO UPDATE SET
            raw_material_opening_stock = EXCLUDED.raw_material_opening_stock,
            raw_material_used = EXCLUDED.raw_material_used,
            raw_material_closing_stock = EXCLUDED.raw_material_closing_stock,
            wip_opening_stock = EXCLUDED.wip_opening_stock,
            wip_closing_stock = EXCLUDED.wip_closing_stock,
            finished_goods_opening_stock = EXCLUDED.finished_goods_opening_stock,
            finished_goods_closing_stock = EXCLUDED.finished_goods_closing_stock,
            stockout_incidents = EXCLUDED.stockout_incidents,
            raw_material_lead_time_days = EXCLUDED.raw_material_lead_time_days,
            updated_at = CURRENT_TIMESTAMP
          RETURNING *
        `;

        const values = [
          company_id,
          entry_month,
          entry_year,
          raw_material_opening_stock || 0,
          raw_material_used || 0,
          finalRawMaterialClosingStock,
          wip_opening_stock || 0,
          wip_closing_stock || 0,
          finished_goods_opening_stock || 0,
          finished_goods_closing_stock || 0,
          stockout_incidents || 0,
          raw_material_lead_time_days || 0,
          entry.created_by ?? entry.craeted_by ?? null
        ];

        const result = await pool.query(query, values);
        results.push(result.rows[0]);
      } catch (error) {
        errors.push({ entry, error: error.message });
      }
    }

    res.status(200).json({
      success: true,
      message: `Successfully processed ${results.length} entries`,
      data: results,
      errors: errors.length > 0 ? errors : undefined
    });
  } catch (error) {
    console.error('Error bulk creating inventory entries:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Get stock valuation report
export const getStockValuation = async (req, res) => {
  try {
    const { company_id, entry_year, entry_month } = req.query;

    if (!company_id) {
      return res.status(400).json({
        success: false,
        message: 'Company ID is required'
      });
    }

    let query = `
      SELECT 
        entry_month,
        entry_year,
        raw_material_opening_stock,
        raw_material_closing_stock,
        wip_opening_stock,
        wip_closing_stock,
        finished_goods_opening_stock,
        finished_goods_closing_stock,
        (raw_material_closing_stock + wip_closing_stock + finished_goods_closing_stock) as total_closing_inventory
      FROM inventory_supply_entries
      WHERE company_id = $1
    `;
    
    const values = [company_id];
    let valueCounter = 2;

    if (entry_year) {
      query += ` AND entry_year = $${valueCounter}`;
      values.push(entry_year);
      valueCounter++;
    }

    if (entry_month) {
      query += ` AND entry_month = $${valueCounter}`;
      values.push(entry_month);
    }

    query += ` ORDER BY entry_year DESC, entry_month DESC`;

    const result = await pool.query(query, values);

    res.status(200).json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Error fetching stock valuation:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};