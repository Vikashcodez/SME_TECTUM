// customer.controller.js
import bcrypt from 'bcryptjs';
import pool from '../config/database.js';

// Create a new customer
export const createCustomer = async (req, res) => {
    const client = await pool.connect();
    try {
        const {
            first_name,
            last_name,
            email,
            phone,
            address_line1,
            address_line2,
            city,
            state,
            country,
            postal_code,
            pan_number,
            gstin_number,
            customer_type,
            company_name,
            industry,
            company_address
        } = req.body;

        if (!first_name || !last_name || !email || !pan_number || !customer_type) {
            return res.status(400).json({
                error: 'Missing required fields: first_name, last_name, email, pan_number, customer_type'
            });
        }

        if (!['individual', 'company'].includes(customer_type)) {
            return res.status(400).json({
                error: 'customer_type must be either "individual" or "company"'
            });
        }

        const defaultPassword = 'welcome';
        const hashedPassword = await bcrypt.hash(defaultPassword, 10);

        await client.query('BEGIN');

        const customerResult = await client.query(
            `INSERT INTO customers (
                first_name, last_name, email, phone, address_line1, address_line2,
                city, state, country, postal_code, pan_number, gstin_number,
                customer_type, password, is_active
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
            RETURNING customer_id, first_name, last_name, email, pan_number, gstin_number, customer_type`,
            [
                first_name,
                last_name,
                email,
                phone || null,
                address_line1 || null,
                address_line2 || null,
                city || null,
                state || null,
                country || null,
                postal_code || null,
                pan_number,
                gstin_number || null,
                customer_type,
                hashedPassword,
                true
            ]
        );

        const customer = customerResult.rows[0];

        if (customer_type === 'company') {
            if (!company_name) {
                await client.query('ROLLBACK');
                return res.status(400).json({
                    error: 'company_name is required for company type customers'
                });
            }

            await client.query(
                `INSERT INTO customer_company_details (
                    customer_id, company_name, industry, pan_number, gstin_number, address
                ) VALUES ($1, $2, $3, $4, $5, $6)`,
                [
                    customer.customer_id,
                    company_name,
                    industry || null,
                    pan_number,
                    gstin_number || null,
                    company_address || null
                ]
            );
        }

        await client.query('COMMIT');

        res.status(201).json({
            success: true,
            message: `Customer created successfully with default password: welcome`,
            data: customer
        });

    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Error creating customer:', error);
        
        if (error.code === '23505') {
            return res.status(409).json({
                error: 'Email or PAN number already exists'
            });
        }

        res.status(500).json({
            error: 'Failed to create customer',
            details: error.message
        });
    } finally {
        client.release();
    }
};

// Get all customers
export const getAllCustomers = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT 
                c.customer_id,
                c.first_name,
                c.last_name,
                c.email,
                c.phone,
                c.address_line1,
                c.address_line2,
                c.city,
                c.state,
                c.country,
                c.postal_code,
                c.pan_number,
                c.gstin_number,
                c.customer_type,
                c.is_active,
                c.created_at,
                c.updated_at,
                cd.company_name,
                cd.industry,
                cd.address as company_address
            FROM customers c
            LEFT JOIN customer_company_details cd ON c.customer_id = cd.customer_id
            ORDER BY c.customer_id DESC`
        );

        res.status(200).json({
            success: true,
            count: result.rows.length,
            data: result.rows
        });

    } catch (error) {
        console.error('Error fetching customers:', error);
        res.status(500).json({
            error: 'Failed to fetch customers',
            details: error.message
        });
    }
};

// Get customer by ID
export const getCustomerById = async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            `SELECT 
                c.customer_id,
                c.first_name,
                c.last_name,
                c.email,
                c.phone,
                c.address_line1,
                c.address_line2,
                c.city,
                c.state,
                c.country,
                c.postal_code,
                c.pan_number,
                c.gstin_number,
                c.customer_type,
                c.is_active,
                c.created_at,
                c.updated_at,
                cd.company_name,
                cd.industry,
                cd.address as company_address
            FROM customers c
            LEFT JOIN customer_company_details cd ON c.customer_id = cd.customer_id
            WHERE c.customer_id = $1`,
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                error: 'Customer not found'
            });
        }

        res.status(200).json({
            success: true,
            data: result.rows[0]
        });

    } catch (error) {
        console.error('Error fetching customer:', error);
        res.status(500).json({
            error: 'Failed to fetch customer',
            details: error.message
        });
    }
};

// Update customer
export const updateCustomer = async (req, res) => {
    const client = await pool.connect();
    try {
        const { id } = req.params;
        const {
            first_name,
            last_name,
            email,
            phone,
            address_line1,
            address_line2,
            city,
            state,
            country,
            postal_code,
            pan_number,
            gstin_number,
            customer_type,
            is_active,
            company_name,
            industry,
            company_address
        } = req.body;

        const customerCheck = await client.query(
            'SELECT customer_id, customer_type FROM customers WHERE customer_id = $1',
            [id]
        );

        if (customerCheck.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({
                error: 'Customer not found'
            });
        }

        await client.query('BEGIN');

        const updateFields = [];
        const updateValues = [];
        let paramCount = 1;

        if (first_name !== undefined) {
            updateFields.push(`first_name = $${paramCount++}`);
            updateValues.push(first_name);
        }
        if (last_name !== undefined) {
            updateFields.push(`last_name = $${paramCount++}`);
            updateValues.push(last_name);
        }
        if (email !== undefined) {
            updateFields.push(`email = $${paramCount++}`);
            updateValues.push(email);
        }
        if (phone !== undefined) {
            updateFields.push(`phone = $${paramCount++}`);
            updateValues.push(phone);
        }
        if (address_line1 !== undefined) {
            updateFields.push(`address_line1 = $${paramCount++}`);
            updateValues.push(address_line1);
        }
        if (address_line2 !== undefined) {
            updateFields.push(`address_line2 = $${paramCount++}`);
            updateValues.push(address_line2);
        }
        if (city !== undefined) {
            updateFields.push(`city = $${paramCount++}`);
            updateValues.push(city);
        }
        if (state !== undefined) {
            updateFields.push(`state = $${paramCount++}`);
            updateValues.push(state);
        }
        if (country !== undefined) {
            updateFields.push(`country = $${paramCount++}`);
            updateValues.push(country);
        }
        if (postal_code !== undefined) {
            updateFields.push(`postal_code = $${paramCount++}`);
            updateValues.push(postal_code);
        }
        if (pan_number !== undefined) {
            updateFields.push(`pan_number = $${paramCount++}`);
            updateValues.push(pan_number);
        }
        if (gstin_number !== undefined) {
            updateFields.push(`gstin_number = $${paramCount++}`);
            updateValues.push(gstin_number);
        }
        if (customer_type !== undefined) {
            updateFields.push(`customer_type = $${paramCount++}`);
            updateValues.push(customer_type);
        }
        if (is_active !== undefined) {
            updateFields.push(`is_active = $${paramCount++}`);
            updateValues.push(is_active);
        }

        updateFields.push(`updated_at = CURRENT_TIMESTAMP`);

        if (updateFields.length > 0) {
            updateValues.push(id);
            const updateQuery = `
                UPDATE customers 
                SET ${updateFields.join(', ')}
                WHERE customer_id = $${paramCount}
                RETURNING *
            `;
            
            await client.query(updateQuery, updateValues);
        }

        const currentCustomerType = customerCheck.rows[0].customer_type;
        const newCustomerType = customer_type || currentCustomerType;

        if (newCustomerType === 'company') {
            const companyCheck = await client.query(
                'SELECT detail_id FROM customer_company_details WHERE customer_id = $1',
                [id]
            );

            const companyUpdateFields = [];
            const companyUpdateValues = [];
            let companyParamCount = 1;

            if (company_name !== undefined) {
                companyUpdateFields.push(`company_name = $${companyParamCount++}`);
                companyUpdateValues.push(company_name);
            }
            if (industry !== undefined) {
                companyUpdateFields.push(`industry = $${companyParamCount++}`);
                companyUpdateValues.push(industry);
            }
            if (pan_number !== undefined) {
                companyUpdateFields.push(`pan_number = $${companyParamCount++}`);
                companyUpdateValues.push(pan_number);
            }
            if (gstin_number !== undefined) {
                companyUpdateFields.push(`gstin_number = $${companyParamCount++}`);
                companyUpdateValues.push(gstin_number);
            }
            if (company_address !== undefined) {
                companyUpdateFields.push(`address = $${companyParamCount++}`);
                companyUpdateValues.push(company_address);
            }

            if (companyCheck.rows.length > 0) {
                if (companyUpdateFields.length > 0) {
                    companyUpdateFields.push(`updated_at = CURRENT_TIMESTAMP`);
                    companyUpdateValues.push(id);
                    
                    const updateCompanyQuery = `
                        UPDATE customer_company_details 
                        SET ${companyUpdateFields.join(', ')}
                        WHERE customer_id = $${companyParamCount}
                    `;
                    
                    await client.query(updateCompanyQuery, companyUpdateValues);
                }
            } else {
                if (!company_name) {
                    await client.query('ROLLBACK');
                    return res.status(400).json({
                        error: 'company_name is required for company type customers'
                    });
                }
                
                await client.query(
                    `INSERT INTO customer_company_details (
                        customer_id, company_name, industry, pan_number, gstin_number, address
                    ) VALUES ($1, $2, $3, $4, $5, $6)`,
                    [
                        id, 
                        company_name || null, 
                        industry || null, 
                        pan_number || null, 
                        gstin_number || null, 
                        company_address || null
                    ]
                );
            }
        } else if (newCustomerType === 'individual') {
            await client.query(
                'DELETE FROM customer_company_details WHERE customer_id = $1',
                [id]
            );
        }

        await client.query('COMMIT');

        const finalResult = await pool.query(
            `SELECT 
                c.*,
                cd.company_name,
                cd.industry,
                cd.address as company_address
            FROM customers c
            LEFT JOIN customer_company_details cd ON c.customer_id = cd.customer_id
            WHERE c.customer_id = $1`,
            [id]
        );

        res.status(200).json({
            success: true,
            message: 'Customer updated successfully',
            data: finalResult.rows[0]
        });

    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Error updating customer:', error);
        
        if (error.code === '23505') {
            return res.status(409).json({
                error: 'Email or PAN number already exists'
            });
        }

        res.status(500).json({
            error: 'Failed to update customer',
            details: error.message
        });
    } finally {
        client.release();
    }
};

// Delete customer
export const deleteCustomer = async (req, res) => {
    const client = await pool.connect();
    try {
        const { id } = req.params;

        const customerCheck = await client.query(
            'SELECT customer_id FROM customers WHERE customer_id = $1',
            [id]
        );

        if (customerCheck.rows.length === 0) {
            return res.status(404).json({
                error: 'Customer not found'
            });
        }

        await client.query('BEGIN');
        await client.query('DELETE FROM customers WHERE customer_id = $1', [id]);
        await client.query('COMMIT');

        res.status(200).json({
            success: true,
            message: 'Customer deleted successfully'
        });

    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Error deleting customer:', error);
        res.status(500).json({
            error: 'Failed to delete customer',
            details: error.message
        });
    } finally {
        client.release();
    }
};

// Reset customer password
export const resetPassword = async (req, res) => {
    try {
        const { id } = req.params;
        
        const customerCheck = await pool.query(
            'SELECT customer_id FROM customers WHERE customer_id = $1',
            [id]
        );

        if (customerCheck.rows.length === 0) {
            return res.status(404).json({
                error: 'Customer not found'
            });
        }

        const defaultPassword = 'welcome';
        const hashedPassword = await bcrypt.hash(defaultPassword, 10);

        await pool.query(
            'UPDATE customers SET password = $1, updated_at = CURRENT_TIMESTAMP WHERE customer_id = $2',
            [hashedPassword, id]
        );

        res.status(200).json({
            success: true,
            message: 'Password reset to default: welcome'
        });

    } catch (error) {
        console.error('Error resetting password:', error);
        res.status(500).json({
            error: 'Failed to reset password',
            details: error.message
        });
    }
};