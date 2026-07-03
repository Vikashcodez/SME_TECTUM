import pool from '../../config/database.js';

// Create a new TDS monthly payment entry
export const createTDSPayment = async (req, res) => {
    try {
        const {
            payment_month,
            due_date,
            paid_date,
            tds_amount
        } = req.body;

        // Validate required fields
        if (!payment_month) {
            return res.status(400).json({
                success: false,
                message: 'payment_month is required'
            });
        }

        const query = `
            INSERT INTO tds_monthly_payments (
                payment_month,
                due_date,
                paid_date,
                tds_amount,
                created_at
            ) VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)
            RETURNING *;
        `;

        const values = [
            payment_month,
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
            payment_month,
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
                payment_month = COALESCE($1, payment_month),
                due_date = COALESCE($2, due_date),
                paid_date = COALESCE($3, paid_date),
                tds_amount = COALESCE($4, tds_amount)
            WHERE tds_payment_id = $5
            RETURNING *;
        `;

        const values = [
            payment_month,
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
            payment_month,
            year,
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
        if (payment_month) {
            query += ` AND payment_month = $${paramCount}`;
            values.push(payment_month);
            paramCount++;
        }

        if (year) {
            query += ` AND EXTRACT(YEAR FROM due_date) = $${paramCount}`;
            values.push(year);
            paramCount++;
        }

        // Add sorting and pagination
        query += ` ORDER BY 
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
        
        if (payment_month) {
            countQuery += ` AND payment_month = '${payment_month}'`;
        }
        if (year) {
            countQuery += ` AND EXTRACT(YEAR FROM due_date) = ${year}`;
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