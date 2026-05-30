import pool from '../../config/database.js'; 


// Note: Your current schema doesn't have updated_at, but adding for consistency
const updateTimestamp = async (qualityEntryId) => {
  try {
    await pool.query(
      'UPDATE monthly_quality_entries SET updated_at = CURRENT_TIMESTAMP WHERE quality_entry_id = $1',
      [qualityEntryId]
    );
  } catch (error) {
    // Column might not exist, ignore error
    console.log('Note: updated_at column not found');
  }
};

// Helper function to calculate rejection rate
const calculateRejectionRate = (totalProduction, rejectedQuantity) => {
  if (!totalProduction || totalProduction === 0) return 0;
  const rate = (rejectedQuantity / totalProduction) * 100;
  return parseFloat(rate.toFixed(2));
};

// Create a new quality entry
export const createQualityEntry = async (req, res) => {
  try {
    const {
      company_id,
      entry_month,
      entry_year,
      total_production_quantity,
      rejected_quantity,
      reworked_quantity,
      customer_complaints,
      rework_cost,
      quality_certifications,
      is_traceability_system
    } = req.body;

    // Validate required fields
    if (!company_id || !entry_month || !entry_year) {
      return res.status(400).json({
        success: false,
        message: 'Company ID, entry month, and entry year are required fields'
      });
    }

    // Auto-calculate rejection rate
    const rejection_rate_percent = calculateRejectionRate(
      total_production_quantity || 0,
      rejected_quantity || 0
    );

    // Check if entry already exists for the same company, month, and year
    const checkQuery = `
      SELECT quality_entry_id FROM monthly_quality_entries 
      WHERE company_id = $1 AND entry_month = $2 AND entry_year = $3
    `;
    const checkResult = await pool.query(checkQuery, [company_id, entry_month, entry_year]);

    if (checkResult.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Quality entry already exists for this company in the specified month and year'
      });
    }

    const query = `
      INSERT INTO monthly_quality_entries (
        company_id, entry_month, entry_year, total_production_quantity,
        rejected_quantity, reworked_quantity, rejection_rate_percent,
        customer_complaints, rework_cost, quality_certifications, is_traceability_system
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      RETURNING *
    `;

    const values = [
      company_id,
      entry_month,
      entry_year,
      total_production_quantity || 0,
      rejected_quantity || 0,
      reworked_quantity || 0,
      rejection_rate_percent,
      customer_complaints || 0,
      rework_cost || 0,
      quality_certifications || null,
      is_traceability_system || false
    ];

    const result = await pool.query(query, values);

    res.status(201).json({
      success: true,
      message: 'Quality entry created successfully',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error creating quality entry:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Edit/Update a quality entry
export const updateQualityEntry = async (req, res) => {
  try {
    const { quality_entry_id } = req.params;
    const {
      company_id,
      entry_month,
      entry_year,
      total_production_quantity,
      rejected_quantity,
      reworked_quantity,
      customer_complaints,
      rework_cost,
      quality_certifications,
      is_traceability_system
    } = req.body;

    // Check if entry exists
    const checkQuery = 'SELECT * FROM monthly_quality_entries WHERE quality_entry_id = $1';
    const checkResult = await pool.query(checkQuery, [quality_entry_id]);

    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Quality entry not found'
      });
    }

    const existingEntry = checkResult.rows[0];

    // Get values for calculation (use new values if provided, else existing)
    const newTotalProduction = total_production_quantity !== undefined ? total_production_quantity : existingEntry.total_production_quantity;
    const newRejectedQuantity = rejected_quantity !== undefined ? rejected_quantity : existingEntry.rejected_quantity;

    // Auto-calculate rejection rate
    const rejection_rate_percent = calculateRejectionRate(newTotalProduction, newRejectedQuantity);

    // Check for duplicate entry (excluding current entry)
    if (company_id || entry_month || entry_year) {
      const duplicateQuery = `
        SELECT quality_entry_id FROM monthly_quality_entries 
        WHERE company_id = COALESCE($1, company_id) 
        AND entry_month = COALESCE($2, entry_month) 
        AND entry_year = COALESCE($3, entry_year)
        AND quality_entry_id != $4
      `;
      const duplicateResult = await pool.query(duplicateQuery, [
        company_id || existingEntry.company_id,
        entry_month || existingEntry.entry_month,
        entry_year || existingEntry.entry_year,
        quality_entry_id
      ]);

      if (duplicateResult.rows.length > 0) {
        return res.status(409).json({
          success: false,
          message: 'Another quality entry already exists for this company in the specified month and year'
        });
      }
    }

    const query = `
      UPDATE monthly_quality_entries 
      SET 
        company_id = COALESCE($1, company_id),
        entry_month = COALESCE($2, entry_month),
        entry_year = COALESCE($3, entry_year),
        total_production_quantity = COALESCE($4, total_production_quantity),
        rejected_quantity = COALESCE($5, rejected_quantity),
        reworked_quantity = COALESCE($6, reworked_quantity),
        rejection_rate_percent = $7,
        customer_complaints = COALESCE($8, customer_complaints),
        rework_cost = COALESCE($9, rework_cost),
        quality_certifications = COALESCE($10, quality_certifications),
        is_traceability_system = COALESCE($11, is_traceability_system)
      WHERE quality_entry_id = $12
      RETURNING *
    `;

    const values = [
      company_id || null,
      entry_month || null,
      entry_year || null,
      total_production_quantity !== undefined ? total_production_quantity : null,
      rejected_quantity !== undefined ? rejected_quantity : null,
      reworked_quantity !== undefined ? reworked_quantity : null,
      rejection_rate_percent,
      customer_complaints !== undefined ? customer_complaints : null,
      rework_cost !== undefined ? rework_cost : null,
      quality_certifications !== undefined ? quality_certifications : null,
      is_traceability_system !== undefined ? is_traceability_system : null,
      quality_entry_id
    ];

    const result = await pool.query(query, values);

    // Try to update timestamp if column exists
    await updateTimestamp(quality_entry_id);

    res.status(200).json({
      success: true,
      message: 'Quality entry updated successfully',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error updating quality entry:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Delete a quality entry
export const deleteQualityEntry = async (req, res) => {
  try {
    const { quality_entry_id } = req.params;

    // Check if entry exists
    const checkQuery = 'SELECT * FROM monthly_quality_entries WHERE quality_entry_id = $1';
    const checkResult = await pool.query(checkQuery, [quality_entry_id]);

    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Quality entry not found'
      });
    }

    const query = 'DELETE FROM monthly_quality_entries WHERE quality_entry_id = $1 RETURNING *';
    const result = await pool.query(query, [quality_entry_id]);

    res.status(200).json({
      success: true,
      message: 'Quality entry deleted successfully',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error deleting quality entry:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Display/Get all quality entries with optional filters
export const getAllQualityEntries = async (req, res) => {
  try {
    const { company_id, entry_year, entry_month, page = 1, limit = 50 } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT 
        mqe.*,
        c.company_name as company_name,
        CASE 
          WHEN mqe.rejection_rate_percent <= 2 THEN 'Excellent'
          WHEN mqe.rejection_rate_percent <= 5 THEN 'Good'
          WHEN mqe.rejection_rate_percent <= 10 THEN 'Average'
          ELSE 'Poor'
        END as quality_rating
      FROM monthly_quality_entries mqe
      LEFT JOIN company c ON mqe.company_id = c.company_id
      WHERE 1=1
    `;
    
    const values = [];
    let valueCounter = 1;

    if (company_id) {
      query += ` AND mqe.company_id = $${valueCounter}`;
      values.push(company_id);
      valueCounter++;
    }

    if (entry_year) {
      query += ` AND mqe.entry_year = $${valueCounter}`;
      values.push(entry_year);
      valueCounter++;
    }

    if (entry_month) {
      query += ` AND mqe.entry_month = $${valueCounter}`;
      values.push(entry_month);
      valueCounter++;
    }

    query += ` ORDER BY mqe.entry_year DESC, mqe.entry_month DESC LIMIT $${valueCounter} OFFSET $${valueCounter + 1}`;
    values.push(limit, offset);

    const result = await pool.query(query, values);

    // Get total count for pagination
    let countQuery = 'SELECT COUNT(*) FROM monthly_quality_entries WHERE 1=1';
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
    console.error('Error fetching quality entries:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Get single quality entry by ID
export const getQualityEntryById = async (req, res) => {
  try {
    const { quality_entry_id } = req.params;

    const query = `
      SELECT 
        mqe.*,
        c.company_name as company_name,
        CASE 
          WHEN mqe.rejection_rate_percent <= 2 THEN 'Excellent'
          WHEN mqe.rejection_rate_percent <= 5 THEN 'Good'
          WHEN mqe.rejection_rate_percent <= 10 THEN 'Average'
          ELSE 'Poor'
        END as quality_rating
      FROM monthly_quality_entries mqe
      LEFT JOIN company c ON mqe.company_id = c.company_id
      WHERE mqe.quality_entry_id = $1
    `;

    const result = await pool.query(query, [quality_entry_id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Quality entry not found'
      });
    }

    res.status(200).json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error fetching quality entry:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Get quality summary statistics
export const getQualitySummary = async (req, res) => {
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
        AVG(rejection_rate_percent) as avg_rejection_rate,
        SUM(total_production_quantity) as total_production,
        SUM(rejected_quantity) as total_rejected,
        SUM(reworked_quantity) as total_reworked,
        SUM(customer_complaints) as total_complaints,
        SUM(rework_cost) as total_rework_cost,
        AVG(rejection_rate_percent) as yearly_avg_rejection_rate,
        COUNT(CASE WHEN is_traceability_system = true THEN 1 END) as months_with_traceability
      FROM monthly_quality_entries
      WHERE company_id = $1 AND entry_year = $2
    `;

    const result = await pool.query(query, [company_id, entry_year]);

    res.status(200).json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error fetching quality summary:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Get quality trend analysis (last 12 months)
export const getQualityTrend = async (req, res) => {
  try {
    const { company_id } = req.query;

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
        rejection_rate_percent,
        total_production_quantity,
        rejected_quantity,
        customer_complaints
      FROM monthly_quality_entries
      WHERE company_id = $1
      ORDER BY entry_year DESC, entry_month DESC
      LIMIT 12
    `;

    const result = await pool.query(query, [company_id]);

    res.status(200).json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Error fetching quality trend:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Bulk import quality entries
export const bulkCreateQualityEntries = async (req, res) => {
  try {
    const { entries } = req.body;

    if (!entries || !Array.isArray(entries) || entries.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide an array of quality entries'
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
          total_production_quantity,
          rejected_quantity,
          reworked_quantity,
          customer_complaints,
          rework_cost,
          quality_certifications,
          is_traceability_system
        } = entry;

        // Auto-calculate rejection rate
        const rejection_rate_percent = calculateRejectionRate(
          total_production_quantity || 0,
          rejected_quantity || 0
        );

        const query = `
          INSERT INTO monthly_quality_entries (
            company_id, entry_month, entry_year, total_production_quantity,
            rejected_quantity, reworked_quantity, rejection_rate_percent,
            customer_complaints, rework_cost, quality_certifications, is_traceability_system
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
          ON CONFLICT (company_id, entry_month, entry_year) 
          DO UPDATE SET
            total_production_quantity = EXCLUDED.total_production_quantity,
            rejected_quantity = EXCLUDED.rejected_quantity,
            reworked_quantity = EXCLUDED.reworked_quantity,
            rejection_rate_percent = EXCLUDED.rejection_rate_percent,
            customer_complaints = EXCLUDED.customer_complaints,
            rework_cost = EXCLUDED.rework_cost,
            quality_certifications = EXCLUDED.quality_certifications,
            is_traceability_system = EXCLUDED.is_traceability_system
          RETURNING *
        `;

        const values = [
          company_id,
          entry_month,
          entry_year,
          total_production_quantity || 0,
          rejected_quantity || 0,
          reworked_quantity || 0,
          rejection_rate_percent,
          customer_complaints || 0,
          rework_cost || 0,
          quality_certifications || null,
          is_traceability_system || false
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
    console.error('Error bulk creating quality entries:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};