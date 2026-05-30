import pool from '../../config/database.js'; 

// Helper function to update timestamps
const updateTimestamp = async (deliveryEntryId) => {
  await pool.query(
    'UPDATE monthly_delivery_entries SET updated_at = CURRENT_TIMESTAMP WHERE delivery_entry_id = $1',
    [deliveryEntryId]
  );
};

// Helper function to calculate on-time delivery percentage
const calculateOnTimePercentage = (totalOrders, onTimeDelivered) => {
  if (totalOrders === 0) return 0;
  return (onTimeDelivered / totalOrders) * 100;
};

// Create a new delivery entry
export const createDeliveryEntry = async (req, res) => {
  try {
    const {
      company_id,
      entry_month,
      entry_year,
      total_orders_received,
      order_delivered_on_time,
      orders_delayed,
      average_lead_time_days,
      delay_reasons,
      created_by
    } = req.body;

    // Validate required fields
    if (!company_id || !entry_month || !entry_year) {
      return res.status(400).json({
        success: false,
        message: 'Company ID, entry month, and entry year are required fields'
      });
    }

    // Calculate on-time delivery percentage
    const on_time_delivery_percent = calculateOnTimePercentage(
      total_orders_received || 0,
      order_delivered_on_time || 0
    );

    // Check if entry already exists for the same company, month, and year
    const checkQuery = `
      SELECT delivery_entry_id FROM monthly_delivery_entries 
      WHERE company_id = $1 AND entry_month = $2 AND entry_year = $3
    `;
    const checkResult = await pool.query(checkQuery, [company_id, entry_month, entry_year]);

    if (checkResult.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Delivery entry already exists for this company in the specified month and year'
      });
    }

    const query = `
      INSERT INTO monthly_delivery_entries (
        company_id, entry_month, entry_year, total_orders_received,
        order_delivered_on_time, orders_delayed, on_time_delivery_percent,
        average_lead_time_days, delay_reasons, created_by
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING *
    `;

    const values = [
      company_id,
      entry_month,
      entry_year,
      total_orders_received || 0,
      order_delivered_on_time || 0,
      orders_delayed || 0,
      on_time_delivery_percent,
      average_lead_time_days || 0,
      delay_reasons || null,
      created_by || null
    ];

    const result = await pool.query(query, values);

    res.status(201).json({
      success: true,
      message: 'Delivery entry created successfully',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error creating delivery entry:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Edit/Update a delivery entry
export const updateDeliveryEntry = async (req, res) => {
  try {
    const { delivery_entry_id } = req.params;
    const {
      company_id,
      entry_month,
      entry_year,
      total_orders_received,
      order_delivered_on_time,
      orders_delayed,
      average_lead_time_days,
      delay_reasons,
      created_by
    } = req.body;

    // Check if entry exists
    const checkQuery = 'SELECT * FROM monthly_delivery_entries WHERE delivery_entry_id = $1';
    const checkResult = await pool.query(checkQuery, [delivery_entry_id]);

    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Delivery entry not found'
      });
    }

    // Calculate on-time delivery percentage
    const on_time_delivery_percent = calculateOnTimePercentage(
      total_orders_received || checkResult.rows[0].total_orders_received,
      order_delivered_on_time || checkResult.rows[0].order_delivered_on_time
    );

    // Check for duplicate entry (excluding current entry)
    if (company_id || entry_month || entry_year) {
      const duplicateQuery = `
        SELECT delivery_entry_id FROM monthly_delivery_entries 
        WHERE company_id = COALESCE($1, company_id) 
        AND entry_month = COALESCE($2, entry_month) 
        AND entry_year = COALESCE($3, entry_year)
        AND delivery_entry_id != $4
      `;
      const duplicateResult = await pool.query(duplicateQuery, [
        company_id || checkResult.rows[0].company_id,
        entry_month || checkResult.rows[0].entry_month,
        entry_year || checkResult.rows[0].entry_year,
        delivery_entry_id
      ]);

      if (duplicateResult.rows.length > 0) {
        return res.status(409).json({
          success: false,
          message: 'Another delivery entry already exists for this company in the specified month and year'
        });
      }
    }

    const query = `
      UPDATE monthly_delivery_entries 
      SET 
        company_id = COALESCE($1, company_id),
        entry_month = COALESCE($2, entry_month),
        entry_year = COALESCE($3, entry_year),
        total_orders_received = COALESCE($4, total_orders_received),
        order_delivered_on_time = COALESCE($5, order_delivered_on_time),
        orders_delayed = COALESCE($6, orders_delayed),
        on_time_delivery_percent = COALESCE($7, on_time_delivery_percent),
        average_lead_time_days = COALESCE($8, average_lead_time_days),
        delay_reasons = COALESCE($9, delay_reasons),
        created_by = COALESCE($10, created_by),
        updated_at = CURRENT_TIMESTAMP
      WHERE delivery_entry_id = $11
      RETURNING *
    `;

    const values = [
      company_id || null,
      entry_month || null,
      entry_year || null,
      total_orders_received || null,
      order_delivered_on_time || null,
      orders_delayed || null,
      on_time_delivery_percent,
      average_lead_time_days || null,
      delay_reasons || null,
      created_by || null,
      delivery_entry_id
    ];

    const result = await pool.query(query, values);

    res.status(200).json({
      success: true,
      message: 'Delivery entry updated successfully',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error updating delivery entry:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Delete a delivery entry
export const deleteDeliveryEntry = async (req, res) => {
  try {
    const { delivery_entry_id } = req.params;

    // Check if entry exists
    const checkQuery = 'SELECT * FROM monthly_delivery_entries WHERE delivery_entry_id = $1';
    const checkResult = await pool.query(checkQuery, [delivery_entry_id]);

    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Delivery entry not found'
      });
    }

    const query = 'DELETE FROM monthly_delivery_entries WHERE delivery_entry_id = $1 RETURNING *';
    const result = await pool.query(query, [delivery_entry_id]);

    res.status(200).json({
      success: true,
      message: 'Delivery entry deleted successfully',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error deleting delivery entry:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Display/Get all delivery entries with optional filters
export const getAllDeliveryEntries = async (req, res) => {
  try {
    const { company_id, entry_year, entry_month, page = 1, limit = 50 } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT 
        mde.*,
        c.company_name as company_name,
        u.employee_name as created_by_name
      FROM monthly_delivery_entries mde
      LEFT JOIN company c ON mde.company_id = c.company_id
      LEFT JOIN users u ON mde.created_by = u.user_id
      WHERE 1=1
    `;
    
    const values = [];
    let valueCounter = 1;

    if (company_id) {
      query += ` AND mde.company_id = $${valueCounter}`;
      values.push(company_id);
      valueCounter++;
    }

    if (entry_year) {
      query += ` AND mde.entry_year = $${valueCounter}`;
      values.push(entry_year);
      valueCounter++;
    }

    if (entry_month) {
      query += ` AND mde.entry_month = $${valueCounter}`;
      values.push(entry_month);
      valueCounter++;
    }

    query += ` ORDER BY mde.entry_year DESC, mde.entry_month DESC LIMIT $${valueCounter} OFFSET $${valueCounter + 1}`;
    values.push(limit, offset);

    const result = await pool.query(query, values);

    // Get total count for pagination
    let countQuery = 'SELECT COUNT(*) FROM monthly_delivery_entries WHERE 1=1';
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
    console.error('Error fetching delivery entries:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Get single delivery entry by ID
export const getDeliveryEntryById = async (req, res) => {
  try {
    const { delivery_entry_id } = req.params;

    const query = `
      SELECT 
        mde.*,
        c.company_name as company_name,
        u.employee_name as created_by_name
      FROM monthly_delivery_entries mde
      LEFT JOIN company c ON mde.company_id = c.company_id
      LEFT JOIN users u ON mde.created_by = u.user_id
      WHERE mde.delivery_entry_id = $1
    `;

    const result = await pool.query(query, [delivery_entry_id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Delivery entry not found'
      });
    }

    res.status(200).json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error fetching delivery entry:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Get summary statistics
export const getDeliverySummary = async (req, res) => {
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
        AVG(on_time_delivery_percent) as avg_on_time_percentage,
        AVG(average_lead_time_days) as avg_lead_time,
        SUM(total_orders_received) as total_orders,
        SUM(order_delivered_on_time) as total_on_time_deliveries,
        SUM(orders_delayed) as total_delayed_orders
      FROM monthly_delivery_entries
      WHERE company_id = $1 AND entry_year = $2
    `;

    const result = await pool.query(query, [company_id, entry_year]);

    res.status(200).json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error fetching delivery summary:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};