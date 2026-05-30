import pool from '../../config/database.js'; 

// Helper function to update timestamp
const updateTimestamp = async (productionEntryId) => {
  await pool.query(
    'UPDATE production_entries SET updated_at = CURRENT_TIMESTAMP WHERE production_entry_id = $1',
    [productionEntryId]
  );
};

// Helper function to calculate capacity utilization
const calculateCapacityUtilization = (actualProduction, installedCapacity) => {
  if (!installedCapacity || installedCapacity === 0) return 0;
  const utilization = (actualProduction / installedCapacity) * 100;
  return parseFloat(utilization.toFixed(2));
};

// Helper function to format date as YYYY-MM-DD
const formatDate = (date) => {
  const d = new Date(date);
  return d.toISOString().split('T')[0];
};

// Create a new production entry
export const createProductionEntry = async (req, res) => {
  try {
    const {
      company_id,
      entry_date,
      installed_capacity,
      actual_production,
      max_monthly_capacity,
      machine_breakdown_frequency,
      workers_adequately_skilled,
      workforce_count,
      machine_downtime_hours,
      raw_material_delay,
      machine_breakdown_delay,
      labour_shortage_delay,
      power_issues_delay,
      planning_scheduling_delay,
      other_delay_reason,
      created_by
    } = req.body;

    // Validate required fields
    if (!company_id || !entry_date) {
      return res.status(400).json({
        success: false,
        message: 'Company ID and entry date are required fields'
      });
    }

    // Auto-calculate capacity utilization
    const capacity_utilization = calculateCapacityUtilization(
      actual_production || 0,
      installed_capacity || 0
    );

    // Check if entry already exists for the same company and date
    const checkQuery = `
      SELECT production_entry_id FROM production_entries 
      WHERE company_id = $1 AND entry_date = $2
    `;
    const checkResult = await pool.query(checkQuery, [company_id, entry_date]);

    if (checkResult.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Production entry already exists for this company on the specified date'
      });
    }

    const query = `
      INSERT INTO production_entries (
        company_id, entry_date, installed_capacity, actual_production,
        capacity_utilization, max_monthly_capacity, machine_breakdown_frequency,
        workers_adequately_skilled, workforce_count, machine_downtime_hours,
        raw_material_delay, machine_breakdown_delay, labour_shortage_delay,
        power_issues_delay, planning_scheduling_delay, other_delay_reason,
        created_by
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
      RETURNING *
    `;

    const values = [
      company_id,
      entry_date,
      installed_capacity || 0,
      actual_production || 0,
      capacity_utilization,
      max_monthly_capacity || 0,
      machine_breakdown_frequency || null,
      workers_adequately_skilled !== undefined ? workers_adequately_skilled : false,
      workforce_count || 0,
      machine_downtime_hours || 0,
      raw_material_delay || false,
      machine_breakdown_delay || false,
      labour_shortage_delay || false,
      power_issues_delay || false,
      planning_scheduling_delay || false,
      other_delay_reason || null,
      created_by || null
    ];

    const result = await pool.query(query, values);

    res.status(201).json({
      success: true,
      message: 'Production entry created successfully',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error creating production entry:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Edit/Update a production entry
export const updateProductionEntry = async (req, res) => {
  try {
    const { production_entry_id } = req.params;
    const {
      company_id,
      entry_date,
      installed_capacity,
      actual_production,
      max_monthly_capacity,
      machine_breakdown_frequency,
      workers_adequately_skilled,
      workforce_count,
      machine_downtime_hours,
      raw_material_delay,
      machine_breakdown_delay,
      labour_shortage_delay,
      power_issues_delay,
      planning_scheduling_delay,
      other_delay_reason,
      created_by
    } = req.body;

    // Check if entry exists
    const checkQuery = 'SELECT * FROM production_entries WHERE production_entry_id = $1';
    const checkResult = await pool.query(checkQuery, [production_entry_id]);

    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Production entry not found'
      });
    }

    const existingEntry = checkResult.rows[0];

    // Get values for calculation (use new values if provided, else existing)
    const newActualProduction = actual_production !== undefined ? actual_production : existingEntry.actual_production;
    const newInstalledCapacity = installed_capacity !== undefined ? installed_capacity : existingEntry.installed_capacity;

    // Auto-calculate capacity utilization
    const capacity_utilization = calculateCapacityUtilization(newActualProduction, newInstalledCapacity);

    // Check for duplicate entry (excluding current entry)
    if (entry_date) {
      const duplicateQuery = `
        SELECT production_entry_id FROM production_entries 
        WHERE company_id = $1 AND entry_date = $2 AND production_entry_id != $3
      `;
      const duplicateResult = await pool.query(duplicateQuery, [
        company_id || existingEntry.company_id,
        entry_date,
        production_entry_id
      ]);

      if (duplicateResult.rows.length > 0) {
        return res.status(409).json({
          success: false,
          message: 'Another production entry already exists for this company on the specified date'
        });
      }
    }

    const query = `
      UPDATE production_entries 
      SET 
        company_id = COALESCE($1, company_id),
        entry_date = COALESCE($2, entry_date),
        installed_capacity = COALESCE($3, installed_capacity),
        actual_production = COALESCE($4, actual_production),
        capacity_utilization = $5,
        max_monthly_capacity = COALESCE($6, max_monthly_capacity),
        machine_breakdown_frequency = COALESCE($7, machine_breakdown_frequency),
        workers_adequately_skilled = COALESCE($8, workers_adequately_skilled),
        workforce_count = COALESCE($9, workforce_count),
        machine_downtime_hours = COALESCE($10, machine_downtime_hours),
        raw_material_delay = COALESCE($11, raw_material_delay),
        machine_breakdown_delay = COALESCE($12, machine_breakdown_delay),
        labour_shortage_delay = COALESCE($13, labour_shortage_delay),
        power_issues_delay = COALESCE($14, power_issues_delay),
        planning_scheduling_delay = COALESCE($15, planning_scheduling_delay),
        other_delay_reason = COALESCE($16, other_delay_reason),
        created_by = COALESCE($17, created_by),
        updated_at = CURRENT_TIMESTAMP
      WHERE production_entry_id = $18
      RETURNING *
    `;

    const values = [
      company_id || null,
      entry_date || null,
      installed_capacity !== undefined ? installed_capacity : null,
      actual_production !== undefined ? actual_production : null,
      capacity_utilization,
      max_monthly_capacity !== undefined ? max_monthly_capacity : null,
      machine_breakdown_frequency !== undefined ? machine_breakdown_frequency : null,
      workers_adequately_skilled !== undefined ? workers_adequately_skilled : null,
      workforce_count !== undefined ? workforce_count : null,
      machine_downtime_hours !== undefined ? machine_downtime_hours : null,
      raw_material_delay !== undefined ? raw_material_delay : null,
      machine_breakdown_delay !== undefined ? machine_breakdown_delay : null,
      labour_shortage_delay !== undefined ? labour_shortage_delay : null,
      power_issues_delay !== undefined ? power_issues_delay : null,
      planning_scheduling_delay !== undefined ? planning_scheduling_delay : null,
      other_delay_reason !== undefined ? other_delay_reason : null,
      created_by !== undefined ? created_by : null,
      production_entry_id
    ];

    const result = await pool.query(query, values);
    await updateTimestamp(production_entry_id);

    res.status(200).json({
      success: true,
      message: 'Production entry updated successfully',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error updating production entry:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Delete a production entry
export const deleteProductionEntry = async (req, res) => {
  try {
    const { production_entry_id } = req.params;

    // Check if entry exists
    const checkQuery = 'SELECT * FROM production_entries WHERE production_entry_id = $1';
    const checkResult = await pool.query(checkQuery, [production_entry_id]);

    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Production entry not found'
      });
    }

    const query = 'DELETE FROM production_entries WHERE production_entry_id = $1 RETURNING *';
    const result = await pool.query(query, [production_entry_id]);

    res.status(200).json({
      success: true,
      message: 'Production entry deleted successfully',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error deleting production entry:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Display/Get all production entries with optional filters
export const getAllProductionEntries = async (req, res) => {
  try {
    const { company_id, start_date, end_date, page = 1, limit = 50 } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT 
        pe.*,
        c.company_name as company_name,
        u.employee_name as created_by_name,
        CASE 
          WHEN pe.capacity_utilization >= 85 THEN 'Excellent'
          WHEN pe.capacity_utilization >= 70 THEN 'Good'
          WHEN pe.capacity_utilization >= 50 THEN 'Average'
          ELSE 'Poor'
        END as utilization_rating,
        CASE 
          WHEN pe.raw_material_delay = true OR pe.machine_breakdown_delay = true OR 
               pe.labour_shortage_delay = true OR pe.power_issues_delay = true OR 
               pe.planning_scheduling_delay = true THEN true
          ELSE false
        END as has_delays
      FROM production_entries pe
      LEFT JOIN company c ON pe.company_id = c.company_id
      LEFT JOIN users u ON pe.created_by = u.user_id
      WHERE 1=1
    `;
    
    const values = [];
    let valueCounter = 1;

    if (company_id) {
      query += ` AND pe.company_id = $${valueCounter}`;
      values.push(company_id);
      valueCounter++;
    }

    if (start_date) {
      query += ` AND pe.entry_date >= $${valueCounter}`;
      values.push(start_date);
      valueCounter++;
    }

    if (end_date) {
      query += ` AND pe.entry_date <= $${valueCounter}`;
      values.push(end_date);
      valueCounter++;
    }

    query += ` ORDER BY pe.entry_date DESC LIMIT $${valueCounter} OFFSET $${valueCounter + 1}`;
    values.push(limit, offset);

    const result = await pool.query(query, values);

    // Get total count for pagination
    let countQuery = 'SELECT COUNT(*) FROM production_entries WHERE 1=1';
    const countValues = [];
    let countCounter = 1;

    if (company_id) {
      countQuery += ` AND company_id = $${countCounter}`;
      countValues.push(company_id);
      countCounter++;
    }

    if (start_date) {
      countQuery += ` AND entry_date >= $${countCounter}`;
      countValues.push(start_date);
      countCounter++;
    }

    if (end_date) {
      countQuery += ` AND entry_date <= $${countCounter}`;
      countValues.push(end_date);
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
    console.error('Error fetching production entries:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Get single production entry by ID
export const getProductionEntryById = async (req, res) => {
  try {
    const { production_entry_id } = req.params;

    const query = `
      SELECT 
        pe.*,
        c.company_name as company_name,
        u.employee_name as created_by_name,
        CASE 
          WHEN pe.capacity_utilization >= 85 THEN 'Excellent'
          WHEN pe.capacity_utilization >= 70 THEN 'Good'
          WHEN pe.capacity_utilization >= 50 THEN 'Average'
          ELSE 'Poor'
        END as utilization_rating
      FROM production_entries pe
      LEFT JOIN company c ON pe.company_id = c.company_id
      LEFT JOIN users u ON pe.created_by = u.user_id
      WHERE pe.production_entry_id = $1
    `;

    const result = await pool.query(query, [production_entry_id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Production entry not found'
      });
    }

    res.status(200).json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error fetching production entry:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Get production summary statistics
export const getProductionSummary = async (req, res) => {
  try {
    const { company_id, start_date, end_date } = req.query;

    if (!company_id) {
      return res.status(400).json({
        success: false,
        message: 'Company ID is required'
      });
    }

    let query = `
      SELECT 
        AVG(capacity_utilization) as avg_capacity_utilization,
        SUM(actual_production) as total_production,
        SUM(installed_capacity) as total_capacity,
        AVG(workforce_count) as avg_workforce,
        SUM(machine_downtime_hours) as total_machine_downtime,
        COUNT(CASE WHEN raw_material_delay = true THEN 1 END) as raw_material_delay_count,
        COUNT(CASE WHEN machine_breakdown_delay = true THEN 1 END) as machine_breakdown_delay_count,
        COUNT(CASE WHEN labour_shortage_delay = true THEN 1 END) as labour_shortage_delay_count,
        COUNT(CASE WHEN power_issues_delay = true THEN 1 END) as power_issues_delay_count,
        COUNT(CASE WHEN planning_scheduling_delay = true THEN 1 END) as planning_scheduling_delay_count,
        COUNT(*) as total_entries
      FROM production_entries
      WHERE company_id = $1
    `;
    
    const values = [company_id];
    let valueCounter = 2;

    if (start_date) {
      query += ` AND entry_date >= $${valueCounter}`;
      values.push(start_date);
      valueCounter++;
    }

    if (end_date) {
      query += ` AND entry_date <= $${valueCounter}`;
      values.push(end_date);
      valueCounter++;
    }

    const result = await pool.query(query, values);

    res.status(200).json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error fetching production summary:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Get production trend analysis
export const getProductionTrend = async (req, res) => {
  try {
    const { company_id, months = 6 } = req.query;

    if (!company_id) {
      return res.status(400).json({
        success: false,
        message: 'Company ID is required'
      });
    }

    const query = `
      SELECT 
        TO_CHAR(entry_date, 'YYYY-MM') as month,
        DATE_TRUNC('month', entry_date) as month_start,
        AVG(capacity_utilization) as avg_capacity_utilization,
        SUM(actual_production) as total_production,
        SUM(installed_capacity) as total_capacity,
        AVG(workforce_count) as avg_workforce,
        SUM(machine_downtime_hours) as total_downtime,
        COUNT(*) as entry_count
      FROM production_entries
      WHERE company_id = $1
      AND entry_date >= DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '${months} months'
      GROUP BY DATE_TRUNC('month', entry_date), TO_CHAR(entry_date, 'YYYY-MM')
      ORDER BY month_start DESC
    `;

    const result = await pool.query(query, [company_id]);

    res.status(200).json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Error fetching production trend:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Bulk create production entries
export const bulkCreateProductionEntries = async (req, res) => {
  try {
    const { entries } = req.body;

    if (!entries || !Array.isArray(entries) || entries.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide an array of production entries'
      });
    }

    const results = [];
    const errors = [];

    for (const entry of entries) {
      try {
        const {
          company_id,
          entry_date,
          installed_capacity,
          actual_production,
          max_monthly_capacity,
          machine_breakdown_frequency,
          workers_adequately_skilled,
          workforce_count,
          machine_downtime_hours,
          raw_material_delay,
          machine_breakdown_delay,
          labour_shortage_delay,
          power_issues_delay,
          planning_scheduling_delay,
          other_delay_reason,
          created_by
        } = entry;

        // Auto-calculate capacity utilization
        const capacity_utilization = calculateCapacityUtilization(
          actual_production || 0,
          installed_capacity || 0
        );

        const query = `
          INSERT INTO production_entries (
            company_id, entry_date, installed_capacity, actual_production,
            capacity_utilization, max_monthly_capacity, machine_breakdown_frequency,
            workers_adequately_skilled, workforce_count, machine_downtime_hours,
            raw_material_delay, machine_breakdown_delay, labour_shortage_delay,
            power_issues_delay, planning_scheduling_delay, other_delay_reason,
            created_by
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
          ON CONFLICT (company_id, entry_date) 
          DO UPDATE SET
            installed_capacity = EXCLUDED.installed_capacity,
            actual_production = EXCLUDED.actual_production,
            capacity_utilization = EXCLUDED.capacity_utilization,
            max_monthly_capacity = EXCLUDED.max_monthly_capacity,
            machine_breakdown_frequency = EXCLUDED.machine_breakdown_frequency,
            workers_adequately_skilled = EXCLUDED.workers_adequately_skilled,
            workforce_count = EXCLUDED.workforce_count,
            machine_downtime_hours = EXCLUDED.machine_downtime_hours,
            raw_material_delay = EXCLUDED.raw_material_delay,
            machine_breakdown_delay = EXCLUDED.machine_breakdown_delay,
            labour_shortage_delay = EXCLUDED.labour_shortage_delay,
            power_issues_delay = EXCLUDED.power_issues_delay,
            planning_scheduling_delay = EXCLUDED.planning_scheduling_delay,
            other_delay_reason = EXCLUDED.other_delay_reason,
            updated_at = CURRENT_TIMESTAMP
          RETURNING *
        `;

        const values = [
          company_id,
          entry_date,
          installed_capacity || 0,
          actual_production || 0,
          capacity_utilization,
          max_monthly_capacity || 0,
          machine_breakdown_frequency || null,
          workers_adequately_skilled !== undefined ? workers_adequately_skilled : false,
          workforce_count || 0,
          machine_downtime_hours || 0,
          raw_material_delay || false,
          machine_breakdown_delay || false,
          labour_shortage_delay || false,
          power_issues_delay || false,
          planning_scheduling_delay || false,
          other_delay_reason || null,
          created_by || null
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
    console.error('Error bulk creating production entries:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};