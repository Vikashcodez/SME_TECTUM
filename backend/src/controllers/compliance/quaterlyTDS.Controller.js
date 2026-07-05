import pool from '../../config/database.js';

// Create a new TDS quarterly return entry
export const createTDSQuarterlyReturn = async (req, res) => {
    try {
        const {
            company_id,
            year,
            quarter,
            form24q_due_date,
            form24q_filed_date,
            form26q_due_date,
            form26q_filed_date,
            form24q_tds_amount,
            form26q_tds_amount
        } = req.body;

        // Validate required fields
        if (!company_id || !year || !quarter) {
            return res.status(400).json({
                success: false,
                message: 'company_id, year and quarter are required'
            });
        }

        const query = `
            INSERT INTO tds_quarterly_returns (
                company_id,
                year,
                quarter,
                form24q_due_date,
                form24q_filed_date,
                form26q_due_date,
                form26q_filed_date,
                form24q_tds_amount,
                form26q_tds_amount,
                created_at
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, CURRENT_TIMESTAMP)
            RETURNING *;
        `;

        const values = [
            company_id,
            year,
            quarter,
            form24q_due_date || null,
            form24q_filed_date || null,
            form26q_due_date || null,
            form26q_filed_date || null,
            form24q_tds_amount || 0,
            form26q_tds_amount || 0
        ];

        const result = await pool.query(query, values);
        
        res.status(201).json({
            success: true,
            message: 'TDS quarterly return created successfully',
            data: result.rows[0]
        });
    } catch (error) {
        console.error('Error creating TDS quarterly return:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create TDS quarterly return',
            error: error.message
        });
    }
};

// Edit/Update a TDS quarterly return entry
export const updateTDSQuarterlyReturn = async (req, res) => {
    try {
        const { id } = req.params;
        const {
            company_id,
            year,
            quarter,
            form24q_due_date,
            form24q_filed_date,
            form26q_due_date,
            form26q_filed_date,
            form24q_tds_amount,
            form26q_tds_amount
        } = req.body;

        // Check if entry exists
        const checkQuery = 'SELECT * FROM tds_quarterly_returns WHERE tds_return_id = $1';
        const checkResult = await pool.query(checkQuery, [id]);
        
        if (checkResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'TDS quarterly return not found'
            });
        }

        const query = `
            UPDATE tds_quarterly_returns SET
                company_id = COALESCE($1, company_id),
                year = COALESCE($2, year),
                quarter = COALESCE($3, quarter),
                form24q_due_date = COALESCE($4, form24q_due_date),
                form24q_filed_date = COALESCE($5, form24q_filed_date),
                form26q_due_date = COALESCE($6, form26q_due_date),
                form26q_filed_date = COALESCE($7, form26q_filed_date),
                form24q_tds_amount = COALESCE($8, form24q_tds_amount),
                form26q_tds_amount = COALESCE($9, form26q_tds_amount)
            WHERE tds_return_id = $10
            RETURNING *;
        `;

        const values = [
            company_id,
            year,
            quarter,
            form24q_due_date,
            form24q_filed_date,
            form26q_due_date,
            form26q_filed_date,
            form24q_tds_amount,
            form26q_tds_amount,
            id
        ];

        const result = await pool.query(query, values);
        
        res.status(200).json({
            success: true,
            message: 'TDS quarterly return updated successfully',
            data: result.rows[0]
        });
    } catch (error) {
        console.error('Error updating TDS quarterly return:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update TDS quarterly return',
            error: error.message
        });
    }
};

// Display a single TDS quarterly return entry by ID
export const getTDSQuarterlyReturnById = async (req, res) => {
    try {
        const { id } = req.params;

        const query = `
            SELECT * FROM tds_quarterly_returns
            WHERE tds_return_id = $1
        `;

        const result = await pool.query(query, [id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'TDS quarterly return not found'
            });
        }

        res.status(200).json({
            success: true,
            data: result.rows[0]
        });
    } catch (error) {
        console.error('Error fetching TDS quarterly return:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch TDS quarterly return',
            error: error.message
        });
    }
};

// Display all TDS quarterly return entries with optional filtering
export const getAllTDSQuarterlyReturns = async (req, res) => {
    try {
        const { 
            company_id,
            year,
            quarter,
            limit = 100,
            offset = 0
        } = req.query;

        let query = `
            SELECT * FROM tds_quarterly_returns
            WHERE 1=1
        `;

        const values = [];
        let paramCount = 1;

        // Add filters if provided
        if (company_id) {
            query += ` AND company_id = $${paramCount}`;
            values.push(company_id);
            paramCount++;
        }

        if (year) {
            query += ` AND year = $${paramCount}`;
            values.push(year);
            paramCount++;
        }

        if (quarter) {
            query += ` AND quarter = $${paramCount}`;
            values.push(quarter);
            paramCount++;
        }

        // Add sorting and pagination
        query += ` ORDER BY year DESC,
                  CASE quarter
                      WHEN 'Q1 (Apr-Jun)' THEN 1
                      WHEN 'Q2 (Jul-Sep)' THEN 2
                      WHEN 'Q3 (Oct-Dec)' THEN 3
                      WHEN 'Q4 (Jan-Mar)' THEN 4
                  END DESC,
                  created_at DESC
                  LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
        values.push(limit, offset);

        const result = await pool.query(query, values);
        
        // Get total count for pagination
        let countQuery = `
            SELECT COUNT(*) as total 
            FROM tds_quarterly_returns
            WHERE 1=1
        `;
        
        if (company_id) {
            countQuery += ` AND company_id = ${company_id}`;
        }
        if (year) {
            countQuery += ` AND year = ${year}`;
        }
        if (quarter) {
            countQuery += ` AND quarter = '${quarter}'`;
        }

        const countResult = await pool.query(countQuery);
        const total = parseInt(countResult.rows[0].total);

        res.status(200).json({
            success: true,
            data: result.rows,
            pagination: {
                total,
                limit: parseInt(limit),
                offset: parseInt(offset),
                currentPage: Math.floor(offset / limit) + 1,
                totalPages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        console.error('Error fetching TDS quarterly returns:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch TDS quarterly returns',
            error: error.message
        });
    }
};