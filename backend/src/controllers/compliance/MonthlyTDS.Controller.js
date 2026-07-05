import pool from '../../config/database.js';

// Create a new TDS monthly payment entry
export const createTDSPayment = async (req, res) => {
    try {
        const {
            company_id,
            payment_month,
            payment_year,
            due_date,
            paid_date,
            tds_amount
        } = req.body;

        // Validate required fields
        if (!company_id || !payment_month || !payment_year) {
            return res.status(400).json({
                success: false,
                message: 'company_id, payment_month and payment_year are required'
            });
        }

        const query = `
            INSERT INTO tds_monthly_payments (
                company_id,
                payment_month,
                payment_year,
                due_date,
                paid_date,
                tds_amount,
                created_at
            ) VALUES ($1, $2, $3, $4, $5, $6, CURRENT_TIMESTAMP)
            RETURNING *;
        `;

        const values = [
            company_id,
            payment_month,
            payment_year,
            due_date || null,
            paid_date || null,
            tds_amount || 0
        ];

        const result = await pool.query(query, values);
        
        res.status(201).json({
            success: true,
            message: 'TDS payment entry created successfully',
            data: result.rows[0]
        });
    } catch (error) {
        console.error('Error creating TDS payment entry:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create TDS payment entry',
            error: error.message
        });
    }
};

// Edit/Update a TDS monthly payment entry
export const updateTDSPayment = async (req, res) => {
    try {
        const { id } = req.params;
        const {
            company_id,
            payment_month,
            payment_year,
            due_date,
            paid_date,
            tds_amount
        } = req.body;

        // Check if entry exists
        const checkQuery = 'SELECT * FROM tds_monthly_payments WHERE tds_payment_id = $1';
        const checkResult = await pool.query(checkQuery, [id]);
        
        if (checkResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'TDS payment entry not found'
            });
        }

        const query = `
            UPDATE tds_monthly_payments SET
                company_id = COALESCE($1, company_id),
                payment_month = COALESCE($2, payment_month),
                payment_year = COALESCE($3, payment_year),
                due_date = COALESCE($4, due_date),
                paid_date = COALESCE($5, paid_date),
                tds_amount = COALESCE($6, tds_amount)
            WHERE tds_payment_id = $7
            RETURNING *;
        `;

        const values = [
            company_id,
            payment_month,
            payment_year,
            due_date,
            paid_date,
            tds_amount,
            id
        ];

        const result = await pool.query(query, values);
        
        res.status(200).json({
            success: true,
            message: 'TDS payment entry updated successfully',
            data: result.rows[0]
        });
    } catch (error) {
        console.error('Error updating TDS payment entry:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update TDS payment entry',
            error: error.message
        });
    }
};

// Display a single TDS payment entry by ID
export const getTDSPaymentById = async (req, res) => {
    try {
        const { id } = req.params;

        const query = `
            SELECT * FROM tds_monthly_payments
            WHERE tds_payment_id = $1
        `;

        const result = await pool.query(query, [id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'TDS payment entry not found'
            });
        }

        res.status(200).json({
            success: true,
            data: result.rows[0]
        });
    } catch (error) {
        console.error('Error fetching TDS payment entry:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch TDS payment entry',
            error: error.message
        });
    }
};

// Display all TDS payment entries with optional filtering
export const getAllTDSPayments = async (req, res) => {
    try {
        const { 
            company_id,
            payment_month,
            payment_year,
            limit = 100,
            offset = 0
        } = req.query;

        let query = `
            SELECT * FROM tds_monthly_payments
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

        if (payment_month) {
            query += ` AND payment_month = $${paramCount}`;
            values.push(payment_month);
            paramCount++;
        }

        if (payment_year) {
            query += ` AND payment_year = $${paramCount}`;
            values.push(payment_year);
            paramCount++;
        }

        // Add sorting and pagination
        query += ` ORDER BY payment_year DESC, 
                  CASE payment_month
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
                  END DESC,
                  created_at DESC
                  LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
        values.push(limit, offset);

        const result = await pool.query(query, values);
        
        // Get total count for pagination
        let countQuery = `
            SELECT COUNT(*) as total 
            FROM tds_monthly_payments
            WHERE 1=1
        `;
        
        if (company_id) {
            countQuery += ` AND company_id = ${company_id}`;
        }
        if (payment_month) {
            countQuery += ` AND payment_month = '${payment_month}'`;
        }
        if (payment_year) {
            countQuery += ` AND payment_year = ${payment_year}`;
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
        console.error('Error fetching TDS payment entries:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch TDS payment entries',
            error: error.message
        });
    }
};