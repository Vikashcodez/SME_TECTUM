import pool from '../../config/database.js';

// Create a new PF filing entry
export const createPFFiling = async (req, res) => {
    try {
        const {
            company_id,
            filing_month,
            year,
            due_date,
            filed_date,
            payment_due_date,
            payment_date,
            employer_contribution,
            employee_contribution
        } = req.body;

        // Validate required fields
        if (!company_id || !filing_month || !year) {
            return res.status(400).json({
                success: false,
                message: 'company_id, filing_month and year are required'
            });
        }

        const query = `
            INSERT INTO pf_filing_tracker (
                company_id,
                filing_month,
                year,
                due_date,
                filed_date,
                payment_due_date,
                payment_date,
                employer_contribution,
                employee_contribution,
                created_at
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, CURRENT_TIMESTAMP)
            RETURNING *;
        `;

        const values = [
            company_id,
            filing_month,
            year,
            due_date || null,
            filed_date || null,
            payment_due_date || null,
            payment_date || null,
            employer_contribution || 0,
            employee_contribution || 0
        ];

        const result = await pool.query(query, values);
        
        res.status(201).json({
            success: true,
            message: 'PF filing entry created successfully',
            data: result.rows[0]
        });
    } catch (error) {
        console.error('Error creating PF filing entry:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create PF filing entry',
            error: error.message
        });
    }
};

// Edit/Update a PF filing entry
export const updatePFFiling = async (req, res) => {
    try {
        const { id } = req.params;
        const {
            company_id,
            filing_month,
            year,
            due_date,
            filed_date,
            payment_due_date,
            payment_date,
            employer_contribution,
            employee_contribution
        } = req.body;

        // Check if entry exists
        const checkQuery = 'SELECT * FROM pf_filing_tracker WHERE pf_filing_id = $1';
        const checkResult = await pool.query(checkQuery, [id]);
        
        if (checkResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'PF filing entry not found'
            });
        }

        const query = `
            UPDATE pf_filing_tracker SET
                company_id = COALESCE($1, company_id),
                filing_month = COALESCE($2, filing_month),
                year = COALESCE($3, year),
                due_date = COALESCE($4, due_date),
                filed_date = COALESCE($5, filed_date),
                payment_due_date = COALESCE($6, payment_due_date),
                payment_date = COALESCE($7, payment_date),
                employer_contribution = COALESCE($8, employer_contribution),
                employee_contribution = COALESCE($9, employee_contribution)
            WHERE pf_filing_id = $10
            RETURNING *;
        `;

        const values = [
            company_id,
            filing_month,
            year,
            due_date,
            filed_date,
            payment_due_date,
            payment_date,
            employer_contribution,
            employee_contribution,
            id
        ];

        const result = await pool.query(query, values);
        
        res.status(200).json({
            success: true,
            message: 'PF filing entry updated successfully',
            data: result.rows[0]
        });
    } catch (error) {
        console.error('Error updating PF filing entry:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update PF filing entry',
            error: error.message
        });
    }
};

// Display a single PF filing entry by ID
export const getPFFilingById = async (req, res) => {
    try {
        const { id } = req.params;

        const query = `
            SELECT * FROM pf_filing_tracker
            WHERE pf_filing_id = $1
        `;

        const result = await pool.query(query, [id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'PF filing entry not found'
            });
        }

        res.status(200).json({
            success: true,
            data: result.rows[0]
        });
    } catch (error) {
        console.error('Error fetching PF filing entry:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch PF filing entry',
            error: error.message
        });
    }
};

// Display all PF filing entries with optional filtering
export const getAllPFFilings = async (req, res) => {
    try {
        const { 
            company_id,
            year, 
            filing_month,
            limit = 100,
            offset = 0
        } = req.query;

        let query = `
            SELECT * FROM pf_filing_tracker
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

        if (filing_month) {
            query += ` AND filing_month = $${paramCount}`;
            values.push(filing_month);
            paramCount++;
        }

        // Add sorting and pagination
        query += ` ORDER BY year DESC, 
                  CASE filing_month
                      WHEN 'January' THEN 1
                      WHEN 'February' THEN 2
                      WHEN 'March' THEN 3
                      WHEN 'April' THEN 4
                      WHEN 'May' THEN 5
                      WHEN 'June' THEN 6
                      WHEN 'July' THEN 7
                      WHEN 'August' THEN 8
                      WHEN 'September' THEN 9
                      WHEN 'October' THEN 10
                      WHEN 'November' THEN 11
                      WHEN 'December' THEN 12
                  END DESC
                  LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
        values.push(limit, offset);

        const result = await pool.query(query, values);
        
        // Get total count for pagination
        let countQuery = `
            SELECT COUNT(*) as total 
            FROM pf_filing_tracker
            WHERE 1=1
        `;
        
        if (company_id) {
            countQuery += ` AND company_id = ${company_id}`;
        }
        if (year) {
            countQuery += ` AND year = ${year}`;
        }
        if (filing_month) {
            countQuery += ` AND filing_month = '${filing_month}'`;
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
        console.error('Error fetching PF filing entries:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch PF filing entries',
            error: error.message
        });
    }
};