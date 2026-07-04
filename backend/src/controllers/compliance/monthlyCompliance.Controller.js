import pool from '../../config/database.js';

// Create a new compliance entry
export const createComplianceEntry = async (req, res) => {
    try {
        const {
            company_id,
            financial_year,
            gst_filing_status,
            gst_due_date,
            gst_actual_filing_date,
            gst_payment_delay_days,
            gst_compliance_status,
            filing_discipline,
            license_status,
            regulatory_notice_status,
            environmental_compliance,
            consent_renewals_pending,
            created_by
        } = req.body;

        if (!company_id || !financial_year) {
            return res.status(400).json({
                success: false,
                message: 'company_id and financial_year are required'
            });
        }

        const query = `
            INSERT INTO monthly_compliance_entries (
                company_id,
                financial_year,
                gst_filing_status,
                gst_due_date,
                gst_actual_filing_date,
                gst_payment_delay_days,
                gst_compliance_status,
                filing_discipline,
                license_status,
                regulatory_notice_status,
                environmental_compliance,
                consent_renewals_pending,
                created_by,
                created_at,
                updated_at
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
            RETURNING *;
        `;

        const values = [
            company_id,
            financial_year,
            gst_filing_status || null,
            gst_due_date || null,
            gst_actual_filing_date || null,
            gst_payment_delay_days || 0,
            gst_compliance_status || null,
            filing_discipline || null,
            license_status || null,
            regulatory_notice_status || null,
            environmental_compliance !== undefined ? environmental_compliance : true,
            consent_renewals_pending || false,
            created_by || null
        ];

        const result = await pool.query(query, values);
        
        res.status(201).json({
            success: true,
            data: result.rows[0]
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Edit/Update a compliance entry
export const updateComplianceEntry = async (req, res) => {
    try {
        const { id } = req.params;
        const {
            company_id,
            financial_year,
            gst_filing_status,
            gst_due_date,
            gst_actual_filing_date,
            gst_payment_delay_days,
            gst_compliance_status,
            filing_discipline,
            license_status,
            regulatory_notice_status,
            environmental_compliance,
            consent_renewals_pending,
            created_by
        } = req.body;

        const checkQuery = 'SELECT * FROM monthly_compliance_entries WHERE compliance_id = $1';
        const checkResult = await pool.query(checkQuery, [id]);
        
        if (checkResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Entry not found'
            });
        }

        const query = `
            UPDATE monthly_compliance_entries SET
                company_id = COALESCE($1, company_id),
                financial_year = COALESCE($2, financial_year),
                gst_filing_status = COALESCE($3, gst_filing_status),
                gst_due_date = COALESCE($4, gst_due_date),
                gst_actual_filing_date = COALESCE($5, gst_actual_filing_date),
                gst_payment_delay_days = COALESCE($6, gst_payment_delay_days),
                gst_compliance_status = COALESCE($7, gst_compliance_status),
                filing_discipline = COALESCE($8, filing_discipline),
                license_status = COALESCE($9, license_status),
                regulatory_notice_status = COALESCE($10, regulatory_notice_status),
                environmental_compliance = COALESCE($11, environmental_compliance),
                consent_renewals_pending = COALESCE($12, consent_renewals_pending),
                created_by = COALESCE($13, created_by),
                updated_at = CURRENT_TIMESTAMP
            WHERE compliance_id = $14
            RETURNING *;
        `;

        const values = [
            company_id,
            financial_year,
            gst_filing_status,
            gst_due_date,
            gst_actual_filing_date,
            gst_payment_delay_days,
            gst_compliance_status,
            filing_discipline,
            license_status,
            regulatory_notice_status,
            environmental_compliance,
            consent_renewals_pending,
            created_by,
            id
        ];

        const result = await pool.query(query, values);
        
        res.status(200).json({
            success: true,
            data: result.rows[0]
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Display a compliance entry by ID
export const getComplianceEntry = async (req, res) => {
    try {
        const { id } = req.params;

        const query = `
            SELECT 
                mce.*,
                c.company_name,
                u.username as created_by_username
            FROM monthly_compliance_entries mce
            LEFT JOIN company c ON mce.company_id = c.company_id
            LEFT JOIN users u ON mce.created_by = u.user_id
            WHERE mce.compliance_id = $1
        `;

        const result = await pool.query(query, [id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Entry not found'
            });
        }

        res.status(200).json({
            success: true,
            data: result.rows[0]
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Get all compliance entries with optional filtering
export const getAllComplianceEntries = async (req, res) => {
    try {
        const { 
            company_id, 
            financial_year, 
            gst_compliance_status,
            license_status,
            limit = 100,
            offset = 0,
            search
        } = req.query;

        // Validate company_id is a valid integer
        const companyIdInt = company_id ? parseInt(company_id) : null;
        if (company_id && isNaN(companyIdInt)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid company_id: must be an integer'
            });
        }

        let query = `
            SELECT 
                mce.*,
                c.company_name
            FROM monthly_compliance_entries mce
            LEFT JOIN company c ON mce.company_id = c.company_id
            LEFT JOIN users u ON mce.created_by = u.user_id
            WHERE 1=1
        `;

        const values = [];
        let paramCount = 1;

        // Add filters if provided
        if (companyIdInt) {
            query += ` AND mce.company_id = $${paramCount}`;
            values.push(companyIdInt);
            paramCount++;
        }

        if (financial_year) {
            query += ` AND mce.financial_year = $${paramCount}`;
            values.push(financial_year);
            paramCount++;
        }

        if (gst_compliance_status) {
            query += ` AND mce.gst_compliance_status = $${paramCount}`;
            values.push(gst_compliance_status);
            paramCount++;
        }

        if (license_status) {
            query += ` AND mce.license_status = $${paramCount}`;
            values.push(license_status);
            paramCount++;
        }

        if (search) {
            query += ` AND (c.company_name ILIKE $${paramCount} OR mce.financial_year::text ILIKE $${paramCount})`;
            values.push(`%${search}%`);
            paramCount++;
        }

        // Add sorting and pagination
        query += ` ORDER BY mce.created_at DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
        values.push(limit, offset);

        const result = await pool.query(query, values);
        
        // Get total count for pagination - USE PARAMETERIZED QUERY HERE TOO
        let countQuery = `
            SELECT COUNT(*) as total 
            FROM monthly_compliance_entries mce
            LEFT JOIN company c ON mce.company_id = c.company_id
            WHERE 1=1
        `;
        
        const countValues = [];
        let countParamCount = 1;
        
        if (companyIdInt) {
            countQuery += ` AND mce.company_id = $${countParamCount}`;
            countValues.push(companyIdInt);
            countParamCount++;
        }
        if (financial_year) {
            countQuery += ` AND mce.financial_year = $${countParamCount}`;
            countValues.push(financial_year);
            countParamCount++;
        }
        if (gst_compliance_status) {
            countQuery += ` AND mce.gst_compliance_status = $${countParamCount}`;
            countValues.push(gst_compliance_status);
            countParamCount++;
        }
        if (license_status) {
            countQuery += ` AND mce.license_status = $${countParamCount}`;
            countValues.push(license_status);
            countParamCount++;
        }
        if (search) {
            countQuery += ` AND (c.company_name ILIKE $${countParamCount} OR mce.financial_year::text ILIKE $${countParamCount})`;
            countValues.push(`%${search}%`);
            countParamCount++;
        }

        const countResult = await pool.query(countQuery, countValues);
        const total = parseInt(countResult.rows[0].total);

        // Get status counts for dashboard - USE PARAMETERIZED QUERY
        let statusCountQuery = `
            SELECT 
                COUNT(CASE WHEN gst_compliance_status = 'Fully Compliant' THEN 1 END) as fully_compliant,
                COUNT(CASE WHEN gst_compliance_status = 'Partially Compliant' THEN 1 END) as partially_compliant
            FROM monthly_compliance_entries mce
            WHERE 1=1
        `;
        
        const statusValues = [];
        let statusParamCount = 1;
        
        if (companyIdInt) {
            statusCountQuery += ` AND mce.company_id = $${statusParamCount}`;
            statusValues.push(companyIdInt);
            statusParamCount++;
        }
        
        const statusCountResult = await pool.query(statusCountQuery, statusValues);

        res.status(200).json({
            success: true,
            data: result.rows,
            pagination: {
                total,
                limit: parseInt(limit),
                offset: parseInt(offset),
                currentPage: Math.floor(offset / limit) + 1,
                totalPages: Math.ceil(total / limit)
            },
            status_counts: statusCountResult.rows[0]
        });
    } catch (error) {
        console.error('Error fetching compliance entries:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch compliance entries',
            error: error.message
        });
    }
};