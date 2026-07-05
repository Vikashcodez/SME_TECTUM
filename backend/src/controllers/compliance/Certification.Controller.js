import pool from '../../config/database.js';

// Create a new compliance license
export const createComplianceLicense = async (req, res) => {
    try {
        const {
            company_id,
            license_name,
            expiry_date
        } = req.body;

        // Validate required fields
        if (!company_id || !license_name) {
            return res.status(400).json({
                success: false,
                message: 'company_id and license_name are required'
            });
        }

        const query = `
            INSERT INTO compliance_licenses (
                company_id,
                license_name,
                expiry_date,
                created_at
            ) VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
            RETURNING *;
        `;

        const values = [
            company_id,
            license_name,
            expiry_date || null
        ];

        const result = await pool.query(query, values);
        
        res.status(201).json({
            success: true,
            message: 'Compliance license created successfully',
            data: result.rows[0]
        });
    } catch (error) {
        console.error('Error creating compliance license:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create compliance license',
            error: error.message
        });
    }
};

// Edit/Update a compliance license
export const updateComplianceLicense = async (req, res) => {
    try {
        const { id } = req.params;
        const {
            company_id,
            license_name,
            expiry_date
        } = req.body;

        // Check if entry exists
        const checkQuery = 'SELECT * FROM compliance_licenses WHERE license_id = $1';
        const checkResult = await pool.query(checkQuery, [id]);
        
        if (checkResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Compliance license not found'
            });
        }

        const query = `
            UPDATE compliance_licenses SET
                company_id = COALESCE($1, company_id),
                license_name = COALESCE($2, license_name),
                expiry_date = COALESCE($3, expiry_date)
            WHERE license_id = $4
            RETURNING *;
        `;

        const values = [
            company_id,
            license_name,
            expiry_date,
            id
        ];

        const result = await pool.query(query, values);
        
        res.status(200).json({
            success: true,
            message: 'Compliance license updated successfully',
            data: result.rows[0]
        });
    } catch (error) {
        console.error('Error updating compliance license:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update compliance license',
            error: error.message
        });
    }
};

// Display a single compliance license by ID
export const getComplianceLicenseById = async (req, res) => {
    try {
        const { id } = req.params;

        const query = `
            SELECT * FROM compliance_licenses
            WHERE license_id = $1
        `;

        const result = await pool.query(query, [id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Compliance license not found'
            });
        }

        res.status(200).json({
            success: true,
            data: result.rows[0]
        });
    } catch (error) {
        console.error('Error fetching compliance license:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch compliance license',
            error: error.message
        });
    }
};

// Display all compliance licenses with optional filtering
export const getAllComplianceLicenses = async (req, res) => {
    try {
        const { 
            company_id,
            search,
            status,
            limit = 100,
            offset = 0
        } = req.query;

        let query = `
            SELECT * FROM compliance_licenses
            WHERE 1=1
        `;

        const values = [];
        let paramCount = 1;

        // Add company filter
        if (company_id) {
            query += ` AND company_id = $${paramCount}`;
            values.push(company_id);
            paramCount++;
        }

        // Add search filter
        if (search) {
            query += ` AND license_name ILIKE $${paramCount}`;
            values.push(`%${search}%`);
            paramCount++;
        }

        // Add status filter (expired, expiring_soon, valid)
        if (status) {
            const currentDate = new Date().toISOString().split('T')[0];
            if (status === 'expired') {
                query += ` AND expiry_date < $${paramCount}`;
                values.push(currentDate);
                paramCount++;
            } else if (status === 'expiring_soon') {
                const futureDate = new Date();
                futureDate.setDate(futureDate.getDate() + 30);
                const futureDateStr = futureDate.toISOString().split('T')[0];
                query += ` AND expiry_date >= $${paramCount} AND expiry_date <= $${paramCount + 1}`;
                values.push(currentDate, futureDateStr);
                paramCount += 2;
            } else if (status === 'valid') {
                const futureDate = new Date();
                futureDate.setDate(futureDate.getDate() + 30);
                const futureDateStr = futureDate.toISOString().split('T')[0];
                query += ` AND expiry_date > $${paramCount}`;
                values.push(futureDateStr);
                paramCount++;
            }
        }

        // Add sorting and pagination
        query += ` ORDER BY expiry_date ASC, license_name ASC
                  LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
        values.push(limit, offset);

        const result = await pool.query(query, values);
        
        // Get total count for pagination
        let countQuery = `
            SELECT COUNT(*) as total 
            FROM compliance_licenses
            WHERE 1=1
        `;
        
        if (company_id) {
            countQuery += ` AND company_id = ${company_id}`;
        }
        if (search) {
            countQuery += ` AND license_name ILIKE '%${search}%'`;
        }
        if (status) {
            const currentDate = new Date().toISOString().split('T')[0];
            if (status === 'expired') {
                countQuery += ` AND expiry_date < '${currentDate}'`;
            } else if (status === 'expiring_soon') {
                const futureDate = new Date();
                futureDate.setDate(futureDate.getDate() + 30);
                const futureDateStr = futureDate.toISOString().split('T')[0];
                countQuery += ` AND expiry_date >= '${currentDate}' AND expiry_date <= '${futureDateStr}'`;
            } else if (status === 'valid') {
                const futureDate = new Date();
                futureDate.setDate(futureDate.getDate() + 30);
                const futureDateStr = futureDate.toISOString().split('T')[0];
                countQuery += ` AND expiry_date > '${futureDateStr}'`;
            }
        }

        const countResult = await pool.query(countQuery);
        const total = parseInt(countResult.rows[0].total);

        // Get status counts for dashboard (filtered by company)
        const currentDate = new Date().toISOString().split('T')[0];
        const futureDate = new Date();
        futureDate.setDate(futureDate.getDate() + 30);
        const futureDateStr = futureDate.toISOString().split('T')[0];

        let statusCountQuery = `
            SELECT 
                COUNT(CASE WHEN expiry_date < '${currentDate}' THEN 1 END) as expired,
                COUNT(CASE WHEN expiry_date >= '${currentDate}' AND expiry_date <= '${futureDateStr}' THEN 1 END) as expiring_soon,
                COUNT(CASE WHEN expiry_date > '${futureDateStr}' THEN 1 END) as valid
            FROM compliance_licenses
            WHERE 1=1
        `;
        
        if (company_id) {
            statusCountQuery += ` AND company_id = ${company_id}`;
        }

        const statusCountResult = await pool.query(statusCountQuery);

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
        console.error('Error fetching compliance licenses:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch compliance licenses',
            error: error.message
        });
    }
};