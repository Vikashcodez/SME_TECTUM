import pool from '../../config/database.js'; 

// Helper function to update timestamp
const updateTimestamp = async (oemReadinessId) => {
  await pool.query(
    'UPDATE oem_readiness_entries SET updated_at = CURRENT_TIMESTAMP WHERE oem_readiness_id = $1',
    [oemReadinessId]
  );
};

// Helper function to calculate OEM Readiness Score
const calculateReadinessScore = (data) => {
  let score = 0;
  
  // Production Capacity Score (max 25 points)
  // Assumes 10,000 units per month as benchmark for full points
  const capacityScore = Math.min(25, (data.production_capacity_per_month / 10000) * 25);
  score += capacityScore;
  
  // Utilization Rate Score (max 20 points)
  const utilizationScore = Math.min(20, (data.current_utilization_percent / 100) * 20);
  score += utilizationScore;
  
  // Quality Certification Score (max 20 points)
  let certScore = 0;
  if (data.quality_certification) {
    const certs = data.quality_certification.toLowerCase();
    if (certs.includes('iso 9001')) certScore += 10;
    if (certs.includes('iatf 16949')) certScore += 10;
    if (certs.includes('six sigma')) certScore += 5;
    if (certs.includes('lean')) certScore += 5;
    if (certs.includes('total quality management') || certs.includes('tqm')) certScore += 3;
    if (certs.includes('kaizen')) certScore += 2;
    certScore = Math.min(20, certScore);
  }
  score += certScore;
  
  // Major Customers Score (max 15 points)
  const customerScore = Math.min(15, data.major_customers_count * 3);
  score += customerScore;
  
  // Years in Operation Score (max 10 points)
  const yearsScore = Math.min(10, data.years_in_operation);
  score += yearsScore;
  
  // Skilled Workforce Score (max 10 points)
  // Assumes 500+ skilled workers for full points
  const workforceScore = Math.min(10, (data.skilled_workforce_count / 500) * 10);
  score += workforceScore;
  
  return Math.round(score * 10) / 10;
};

// Get readiness level based on score
const getReadinessLevel = (score) => {
  if (score >= 85) return { level: 'Excellent', color: 'text-emerald-600', bg: 'bg-emerald-100', status: 'Fully Ready', icon: '🏆' };
  if (score >= 70) return { level: 'Good', color: 'text-sky-600', bg: 'bg-sky-100', status: 'Ready', icon: '✅' };
  if (score >= 50) return { level: 'Average', color: 'text-amber-600', bg: 'bg-amber-100', status: 'Partially Ready', icon: '⚠️' };
  if (score >= 30) return { level: 'Poor', color: 'text-orange-600', bg: 'bg-orange-100', status: 'Needs Improvement', icon: '🔴' };
  return { level: 'Critical', color: 'text-rose-600', bg: 'bg-rose-100', status: 'Not Ready', icon: '❌' };
};

// Get month name
const getMonthName = (month) => {
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  return months[month - 1];
};

// Create a new OEM readiness entry
export const createOEMReadinessEntry = async (req, res) => {
  try {
    const {
      company_id,
      entry_month,
      entry_year,
      production_capacity_per_month,
      current_utilization_percent,
      quality_certification,
      major_customers_count,
      years_in_operation,
      skilled_workforce_count,
      created_by
    } = req.body;

    // Validate required fields
    if (!company_id || !entry_month || !entry_year) {
      return res.status(400).json({
        success: false,
        message: 'Company ID, entry month, and entry year are required fields'
      });
    }

    // Validate month range
    if (entry_month < 1 || entry_month > 12) {
      return res.status(400).json({
        success: false,
        message: 'Entry month must be between 1 and 12'
      });
    }

    // Check if entry already exists for the same company, month, and year
    const checkQuery = `
      SELECT oem_readiness_id FROM oem_readiness_entries 
      WHERE company_id = $1 AND entry_month = $2 AND entry_year = $3
    `;
    const checkResult = await pool.query(checkQuery, [company_id, entry_month, entry_year]);

    if (checkResult.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: `OEM readiness entry already exists for ${getMonthName(entry_month)} ${entry_year}`
      });
    }

    // Prepare data for readiness score calculation
    const readinessData = {
      production_capacity_per_month: production_capacity_per_month || 0,
      current_utilization_percent: current_utilization_percent || 0,
      quality_certification: quality_certification || '',
      major_customers_count: major_customers_count || 0,
      years_in_operation: years_in_operation || 0,
      skilled_workforce_count: skilled_workforce_count || 0
    };

    // Calculate OEM Readiness Score
    const oem_readiness_score = calculateReadinessScore(readinessData);
    const readinessLevel = getReadinessLevel(oem_readiness_score);

    const query = `
      INSERT INTO oem_readiness_entries (
        company_id, entry_month, entry_year, production_capacity_per_month,
        current_utilization_percent, quality_certification,
        major_customers_count, years_in_operation, skilled_workforce_count,
        created_by
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING *
    `;

    const values = [
      company_id,
      entry_month,
      entry_year,
      production_capacity_per_month || 0,
      current_utilization_percent || 0,
      quality_certification || null,
      major_customers_count || 0,
      years_in_operation || 0,
      skilled_workforce_count || 0,
      created_by || null
    ];

    const result = await pool.query(query, values);
    
    // Add calculated fields to response
    const responseData = {
      ...result.rows[0],
      oem_readiness_score,
      readiness_level: readinessLevel.level,
      readiness_status: readinessLevel.status,
      month_name: getMonthName(entry_month)
    };

    res.status(201).json({
      success: true,
      message: 'OEM readiness entry created successfully',
      data: responseData
    });
  } catch (error) {
    console.error('Error creating OEM readiness entry:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Edit/Update an OEM readiness entry
export const updateOEMReadinessEntry = async (req, res) => {
  try {
    const { oem_readiness_id } = req.params;
    const {
      company_id,
      entry_month,
      entry_year,
      production_capacity_per_month,
      current_utilization_percent,
      quality_certification,
      major_customers_count,
      years_in_operation,
      skilled_workforce_count,
      created_by
    } = req.body;

    // Check if entry exists
    const checkQuery = 'SELECT * FROM oem_readiness_entries WHERE oem_readiness_id = $1';
    const checkResult = await pool.query(checkQuery, [oem_readiness_id]);

    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'OEM readiness entry not found'
      });
    }

    const existingEntry = checkResult.rows[0];

    // Validate month range if provided
    if (entry_month && (entry_month < 1 || entry_month > 12)) {
      return res.status(400).json({
        success: false,
        message: 'Entry month must be between 1 and 12'
      });
    }

    // Prepare data for readiness score calculation
    const readinessData = {
      production_capacity_per_month: production_capacity_per_month !== undefined ? production_capacity_per_month : existingEntry.production_capacity_per_month,
      current_utilization_percent: current_utilization_percent !== undefined ? current_utilization_percent : existingEntry.current_utilization_percent,
      quality_certification: quality_certification !== undefined ? quality_certification : existingEntry.quality_certification,
      major_customers_count: major_customers_count !== undefined ? major_customers_count : existingEntry.major_customers_count,
      years_in_operation: years_in_operation !== undefined ? years_in_operation : existingEntry.years_in_operation,
      skilled_workforce_count: skilled_workforce_count !== undefined ? skilled_workforce_count : existingEntry.skilled_workforce_count
    };

    // Recalculate OEM Readiness Score
    const oem_readiness_score = calculateReadinessScore(readinessData);

    // Check for duplicate entry (excluding current entry)
    if (entry_month || entry_year) {
      const duplicateQuery = `
        SELECT oem_readiness_id FROM oem_readiness_entries 
        WHERE company_id = $1 
        AND entry_month = COALESCE($2, entry_month)
        AND entry_year = COALESCE($3, entry_year)
        AND oem_readiness_id != $4
      `;
      const duplicateResult = await pool.query(duplicateQuery, [
        company_id || existingEntry.company_id,
        entry_month || existingEntry.entry_month,
        entry_year || existingEntry.entry_year,
        oem_readiness_id
      ]);

      if (duplicateResult.rows.length > 0) {
        return res.status(409).json({
          success: false,
          message: 'Another OEM readiness entry already exists for this period'
        });
      }
    }

    const query = `
      UPDATE oem_readiness_entries 
      SET 
        company_id = COALESCE($1, company_id),
        entry_month = COALESCE($2, entry_month),
        entry_year = COALESCE($3, entry_year),
        production_capacity_per_month = COALESCE($4, production_capacity_per_month),
        current_utilization_percent = COALESCE($5, current_utilization_percent),
        quality_certification = COALESCE($6, quality_certification),
        major_customers_count = COALESCE($7, major_customers_count),
        years_in_operation = COALESCE($8, years_in_operation),
        skilled_workforce_count = COALESCE($9, skilled_workforce_count),
        created_by = COALESCE($10, created_by),
        updated_at = CURRENT_TIMESTAMP
      WHERE oem_readiness_id = $11
      RETURNING *
    `;

    const values = [
      company_id || null,
      entry_month !== undefined ? entry_month : null,
      entry_year !== undefined ? entry_year : null,
      production_capacity_per_month !== undefined ? production_capacity_per_month : null,
      current_utilization_percent !== undefined ? current_utilization_percent : null,
      quality_certification !== undefined ? quality_certification : null,
      major_customers_count !== undefined ? major_customers_count : null,
      years_in_operation !== undefined ? years_in_operation : null,
      skilled_workforce_count !== undefined ? skilled_workforce_count : null,
      created_by !== undefined ? created_by : null,
      oem_readiness_id
    ];

    const result = await pool.query(query, values);
    await updateTimestamp(oem_readiness_id);

    const readinessLevel = getReadinessLevel(oem_readiness_score);
    const responseData = {
      ...result.rows[0],
      oem_readiness_score,
      readiness_level: readinessLevel.level,
      readiness_status: readinessLevel.status,
      month_name: getMonthName(result.rows[0].entry_month)
    };

    res.status(200).json({
      success: true,
      message: 'OEM readiness entry updated successfully',
      data: responseData
    });
  } catch (error) {
    console.error('Error updating OEM readiness entry:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Delete an OEM readiness entry
export const deleteOEMReadinessEntry = async (req, res) => {
  try {
    const { oem_readiness_id } = req.params;

    // Check if entry exists
    const checkQuery = 'SELECT * FROM oem_readiness_entries WHERE oem_readiness_id = $1';
    const checkResult = await pool.query(checkQuery, [oem_readiness_id]);

    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'OEM readiness entry not found'
      });
    }

    const query = 'DELETE FROM oem_readiness_entries WHERE oem_readiness_id = $1 RETURNING *';
    const result = await pool.query(query, [oem_readiness_id]);

    res.status(200).json({
      success: true,
      message: 'OEM readiness entry deleted successfully',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error deleting OEM readiness entry:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Display/Get all OEM readiness entries with optional filters
export const getAllOEMReadinessEntries = async (req, res) => {
  try {
    const { company_id, entry_year, entry_month, page = 1, limit = 50 } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT 
        ore.*,
        c.company_name as company_name,
        u.employee_name as created_by_name,
        -- Calculate readiness score dynamically
        ROUND(
          LEAST(25, (ore.production_capacity_per_month / 10000) * 25) +
          LEAST(20, (ore.current_utilization_percent / 100) * 20) +
          CASE 
            WHEN ore.quality_certification ILIKE '%ISO 9001%' THEN 10 ELSE 0 
          END +
          CASE 
            WHEN ore.quality_certification ILIKE '%IATF 16949%' THEN 10 ELSE 0 
          END +
          CASE 
            WHEN ore.quality_certification ILIKE '%Six Sigma%' THEN 5 ELSE 0 
          END +
          CASE 
            WHEN ore.quality_certification ILIKE '%Lean%' THEN 5 ELSE 0 
          END +
          LEAST(15, ore.major_customers_count * 3) +
          LEAST(10, ore.years_in_operation) +
          LEAST(10, (ore.skilled_workforce_count / 500) * 10)
        , 1) as oem_readiness_score,
        CASE 
          WHEN (
            LEAST(25, (ore.production_capacity_per_month / 10000) * 25) +
            LEAST(20, (ore.current_utilization_percent / 100) * 20) +
            CASE WHEN ore.quality_certification ILIKE '%ISO 9001%' THEN 10 ELSE 0 END +
            CASE WHEN ore.quality_certification ILIKE '%IATF 16949%' THEN 10 ELSE 0 END +
            CASE WHEN ore.quality_certification ILIKE '%Six Sigma%' THEN 5 ELSE 0 END +
            CASE WHEN ore.quality_certification ILIKE '%Lean%' THEN 5 ELSE 0 END +
            LEAST(15, ore.major_customers_count * 3) +
            LEAST(10, ore.years_in_operation) +
            LEAST(10, (ore.skilled_workforce_count / 500) * 10)
          ) >= 85 THEN 'Excellent'
          WHEN (
            LEAST(25, (ore.production_capacity_per_month / 10000) * 25) +
            LEAST(20, (ore.current_utilization_percent / 100) * 20) +
            CASE WHEN ore.quality_certification ILIKE '%ISO 9001%' THEN 10 ELSE 0 END +
            CASE WHEN ore.quality_certification ILIKE '%IATF 16949%' THEN 10 ELSE 0 END +
            CASE WHEN ore.quality_certification ILIKE '%Six Sigma%' THEN 5 ELSE 0 END +
            CASE WHEN ore.quality_certification ILIKE '%Lean%' THEN 5 ELSE 0 END +
            LEAST(15, ore.major_customers_count * 3) +
            LEAST(10, ore.years_in_operation) +
            LEAST(10, (ore.skilled_workforce_count / 500) * 10)
          ) >= 70 THEN 'Good'
          WHEN (
            LEAST(25, (ore.production_capacity_per_month / 10000) * 25) +
            LEAST(20, (ore.current_utilization_percent / 100) * 20) +
            CASE WHEN ore.quality_certification ILIKE '%ISO 9001%' THEN 10 ELSE 0 END +
            CASE WHEN ore.quality_certification ILIKE '%IATF 16949%' THEN 10 ELSE 0 END +
            CASE WHEN ore.quality_certification ILIKE '%Six Sigma%' THEN 5 ELSE 0 END +
            CASE WHEN ore.quality_certification ILIKE '%Lean%' THEN 5 ELSE 0 END +
            LEAST(15, ore.major_customers_count * 3) +
            LEAST(10, ore.years_in_operation) +
            LEAST(10, (ore.skilled_workforce_count / 500) * 10)
          ) >= 50 THEN 'Average'
          WHEN (
            LEAST(25, (ore.production_capacity_per_month / 10000) * 25) +
            LEAST(20, (ore.current_utilization_percent / 100) * 20) +
            CASE WHEN ore.quality_certification ILIKE '%ISO 9001%' THEN 10 ELSE 0 END +
            CASE WHEN ore.quality_certification ILIKE '%IATF 16949%' THEN 10 ELSE 0 END +
            CASE WHEN ore.quality_certification ILIKE '%Six Sigma%' THEN 5 ELSE 0 END +
            CASE WHEN ore.quality_certification ILIKE '%Lean%' THEN 5 ELSE 0 END +
            LEAST(15, ore.major_customers_count * 3) +
            LEAST(10, ore.years_in_operation) +
            LEAST(10, (ore.skilled_workforce_count / 500) * 10)
          ) >= 30 THEN 'Poor'
          ELSE 'Critical'
        END as readiness_level
      FROM oem_readiness_entries ore
      LEFT JOIN company c ON ore.company_id = c.company_id
      LEFT JOIN users u ON ore.created_by = u.user_id
      WHERE 1=1
    `;
    
    const values = [];
    let valueCounter = 1;

    if (company_id) {
      query += ` AND ore.company_id = $${valueCounter}`;
      values.push(company_id);
      valueCounter++;
    }

    if (entry_year) {
      query += ` AND ore.entry_year = $${valueCounter}`;
      values.push(entry_year);
      valueCounter++;
    }

    if (entry_month) {
      query += ` AND ore.entry_month = $${valueCounter}`;
      values.push(entry_month);
      valueCounter++;
    }

    query += ` ORDER BY ore.entry_year DESC, ore.entry_month DESC LIMIT $${valueCounter} OFFSET $${valueCounter + 1}`;
    values.push(limit, offset);

    const result = await pool.query(query, values);

    // Add month names to each row
    const dataWithMonthNames = result.rows.map(row => ({
      ...row,
      month_name: getMonthName(row.entry_month)
    }));

    // Get total count for pagination
    let countQuery = 'SELECT COUNT(*) FROM oem_readiness_entries WHERE 1=1';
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
      data: dataWithMonthNames,
      pagination: {
        current_page: parseInt(page),
        per_page: parseInt(limit),
        total: parseInt(totalCount.rows[0].count),
        total_pages: Math.ceil(parseInt(totalCount.rows[0].count) / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching OEM readiness entries:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Get single OEM readiness entry by ID
export const getOEMReadinessEntryById = async (req, res) => {
  try {
    const { oem_readiness_id } = req.params;

    const query = `
      SELECT 
        ore.*,
        c.company_name as company_name,
        u.employee_name as created_by_name,
        ROUND(
          LEAST(25, (ore.production_capacity_per_month / 10000) * 25) +
          LEAST(20, (ore.current_utilization_percent / 100) * 20) +
          CASE WHEN ore.quality_certification ILIKE '%ISO 9001%' THEN 10 ELSE 0 END +
          CASE WHEN ore.quality_certification ILIKE '%IATF 16949%' THEN 10 ELSE 0 END +
          CASE WHEN ore.quality_certification ILIKE '%Six Sigma%' THEN 5 ELSE 0 END +
          CASE WHEN ore.quality_certification ILIKE '%Lean%' THEN 5 ELSE 0 END +
          LEAST(15, ore.major_customers_count * 3) +
          LEAST(10, ore.years_in_operation) +
          LEAST(10, (ore.skilled_workforce_count / 500) * 10)
        , 1) as oem_readiness_score
      FROM oem_readiness_entries ore
      LEFT JOIN company c ON ore.company_id = c.company_id
      LEFT JOIN users u ON ore.created_by = u.user_id
      WHERE ore.oem_readiness_id = $1
    `;

    const result = await pool.query(query, [oem_readiness_id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'OEM readiness entry not found'
      });
    }

    const readinessLevel = getReadinessLevel(result.rows[0].oem_readiness_score);
    const responseData = {
      ...result.rows[0],
      readiness_level: readinessLevel.level,
      readiness_status: readinessLevel.status,
      month_name: getMonthName(result.rows[0].entry_month)
    };

    res.status(200).json({
      success: true,
      data: responseData
    });
  } catch (error) {
    console.error('Error fetching OEM readiness entry:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Get OEM readiness summary statistics
export const getOEMReadinessSummary = async (req, res) => {
  try {
    const { company_id, entry_year } = req.query;

    if (!company_id) {
      return res.status(400).json({
        success: false,
        message: 'Company ID is required'
      });
    }

    let query = `
      SELECT 
        AVG(production_capacity_per_month) as avg_production_capacity,
        AVG(current_utilization_percent) as avg_utilization,
        AVG(major_customers_count) as avg_customers,
        AVG(years_in_operation) as avg_years_operation,
        AVG(skilled_workforce_count) as avg_workforce,
        COUNT(*) as total_entries,
        MAX(entry_year || '-' || LPAD(entry_month::text, 2, '0')) as latest_period,
        MIN(entry_year || '-' || LPAD(entry_month::text, 2, '0')) as earliest_period,
        -- Count by readiness level
        COUNT(CASE WHEN (
          LEAST(25, (production_capacity_per_month / 10000) * 25) +
          LEAST(20, (current_utilization_percent / 100) * 20) +
          CASE WHEN quality_certification ILIKE '%ISO 9001%' THEN 10 ELSE 0 END +
          CASE WHEN quality_certification ILIKE '%IATF 16949%' THEN 10 ELSE 0 END +
          LEAST(15, major_customers_count * 3) +
          LEAST(10, years_in_operation) +
          LEAST(10, (skilled_workforce_count / 500) * 10)
        ) >= 85 THEN 1 END) as excellent_count,
        COUNT(CASE WHEN (
          LEAST(25, (production_capacity_per_month / 10000) * 25) +
          LEAST(20, (current_utilization_percent / 100) * 20) +
          CASE WHEN quality_certification ILIKE '%ISO 9001%' THEN 10 ELSE 0 END +
          CASE WHEN quality_certification ILIKE '%IATF 16949%' THEN 10 ELSE 0 END +
          LEAST(15, major_customers_count * 3) +
          LEAST(10, years_in_operation) +
          LEAST(10, (skilled_workforce_count / 500) * 10)
        ) >= 70 AND (
          LEAST(25, (production_capacity_per_month / 10000) * 25) +
          LEAST(20, (current_utilization_percent / 100) * 20) +
          CASE WHEN quality_certification ILIKE '%ISO 9001%' THEN 10 ELSE 0 END +
          CASE WHEN quality_certification ILIKE '%IATF 16949%' THEN 10 ELSE 0 END +
          LEAST(15, major_customers_count * 3) +
          LEAST(10, years_in_operation) +
          LEAST(10, (skilled_workforce_count / 500) * 10)
        ) < 85 THEN 1 END) as good_count
      FROM oem_readiness_entries
      WHERE company_id = $1
    `;
    
    const values = [company_id];
    let valueCounter = 2;

    if (entry_year) {
      query += ` AND entry_year = $${valueCounter}`;
      values.push(entry_year);
      valueCounter++;
    }

    const result = await pool.query(query, values);

    // Get latest readiness score
    const latestQuery = `
      SELECT 
        ROUND(
          LEAST(25, (production_capacity_per_month / 10000) * 25) +
          LEAST(20, (current_utilization_percent / 100) * 20) +
          CASE WHEN quality_certification ILIKE '%ISO 9001%' THEN 10 ELSE 0 END +
          CASE WHEN quality_certification ILIKE '%IATF 16949%' THEN 10 ELSE 0 END +
          LEAST(15, major_customers_count * 3) +
          LEAST(10, years_in_operation) +
          LEAST(10, (skilled_workforce_count / 500) * 10)
        , 1) as latest_score,
        entry_month,
        entry_year
      FROM oem_readiness_entries
      WHERE company_id = $1
      ORDER BY entry_year DESC, entry_month DESC
      LIMIT 1
    `;
    
    const latestResult = await pool.query(latestQuery, [company_id]);
    
    const responseData = {
      ...result.rows[0],
      latest_readiness_score: latestResult.rows[0]?.latest_score || 0,
      latest_period_month: latestResult.rows[0]?.entry_month,
      latest_period_year: latestResult.rows[0]?.entry_year
    };

    res.status(200).json({
      success: true,
      data: responseData
    });
  } catch (error) {
    console.error('Error fetching OEM readiness summary:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Get OEM readiness trend
export const getOEMReadinessTrend = async (req, res) => {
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
        production_capacity_per_month,
        current_utilization_percent,
        major_customers_count,
        years_in_operation,
        skilled_workforce_count,
        quality_certification,
        ROUND(
          LEAST(25, (production_capacity_per_month / 10000) * 25) +
          LEAST(20, (current_utilization_percent / 100) * 20) +
          CASE WHEN quality_certification ILIKE '%ISO 9001%' THEN 10 ELSE 0 END +
          CASE WHEN quality_certification ILIKE '%IATF 16949%' THEN 10 ELSE 0 END +
          CASE WHEN quality_certification ILIKE '%Six Sigma%' THEN 5 ELSE 0 END +
          CASE WHEN quality_certification ILIKE '%Lean%' THEN 5 ELSE 0 END +
          LEAST(15, major_customers_count * 3) +
          LEAST(10, years_in_operation) +
          LEAST(10, (skilled_workforce_count / 500) * 10)
        , 1) as readiness_score
      FROM oem_readiness_entries
      WHERE company_id = $1
      ORDER BY entry_year DESC, entry_month DESC
      LIMIT $2
    `;

    const result = await pool.query(query, [company_id, months]);

    // Add readiness level to each row
    const dataWithLevels = result.rows.map(row => ({
      ...row,
      readiness_level: getReadinessLevel(row.readiness_score).level,
      month_name_clean: getMonthName(row.entry_month)
    }));

    res.status(200).json({
      success: true,
      data: dataWithLevels
    });
  } catch (error) {
    console.error('Error fetching OEM readiness trend:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Bulk create OEM readiness entries
export const bulkCreateOEMReadinessEntries = async (req, res) => {
  try {
    const { entries } = req.body;

    if (!entries || !Array.isArray(entries) || entries.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide an array of OEM readiness entries'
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
          production_capacity_per_month,
          current_utilization_percent,
          quality_certification,
          major_customers_count,
          years_in_operation,
          skilled_workforce_count,
          created_by
        } = entry;

        // Validate required fields
        if (!company_id || !entry_month || !entry_year) {
          errors.push({ entry, error: 'Missing required fields (company_id, entry_month, entry_year)' });
          continue;
        }

        const query = `
          INSERT INTO oem_readiness_entries (
            company_id, entry_month, entry_year, production_capacity_per_month,
            current_utilization_percent, quality_certification,
            major_customers_count, years_in_operation, skilled_workforce_count,
            created_by
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
          ON CONFLICT (company_id, entry_month, entry_year) 
          DO UPDATE SET
            production_capacity_per_month = EXCLUDED.production_capacity_per_month,
            current_utilization_percent = EXCLUDED.current_utilization_percent,
            quality_certification = EXCLUDED.quality_certification,
            major_customers_count = EXCLUDED.major_customers_count,
            years_in_operation = EXCLUDED.years_in_operation,
            skilled_workforce_count = EXCLUDED.skilled_workforce_count,
            updated_at = CURRENT_TIMESTAMP
          RETURNING *
        `;

        const values = [
          company_id,
          entry_month,
          entry_year,
          production_capacity_per_month || 0,
          current_utilization_percent || 0,
          quality_certification || null,
          major_customers_count || 0,
          years_in_operation || 0,
          skilled_workforce_count || 0,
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
    console.error('Error bulk creating OEM readiness entries:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};