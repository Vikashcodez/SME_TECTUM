import pool from '../../config/database.js'; // Adjust the path to your database connection

// Helper function to update timestamp
const updateTimestamp = async (entryId) => {
    await pool.query(
        'UPDATE monthly_supplier_entries SET updated_at = CURRENT_TIMESTAMP WHERE supplier_entry_id = $1',
        [entryId]
    );
};

// Helper function to check if entry exists for the month/year
const checkDuplicateEntry = async (companyId, month, year, excludeEntryId = null) => {
    let query = `
        SELECT supplier_entry_id FROM monthly_supplier_entries 
        WHERE company_id = $1 AND entry_month = $2 AND entry_year = $3
    `;
    let values = [companyId, month, year];
    
    if (excludeEntryId) {
        query += ` AND supplier_entry_id != $4`;
        values.push(excludeEntryId);
    }
    
    const result = await pool.query(query, values);
    return result.rows.length > 0;
};

// Create a new monthly supplier entry
export const createMonthlyEntry = async (req, res) => {
    const client = await pool.connect(); // Use client for transaction
    
    try {
        const {
            company_id,
            entry_month,
            entry_year,
            total_purchase,
            supplier_ontime_delivery_percent,
            alternate_suppliers_available,
            payment_discipline,
            price_volatility,
            geographic_concentration,
            import_dependency_percent,
            lead_time_variability_days,
            emergency_backup_plan,
            supplier_financial_stability,
            status,
            created_by,
            transactions = [], // Array of supplier transactions with raw materials
            creditor_ageing = null // Single creditor ageing object
        } = req.body;

        // Validation
        if (!company_id || !entry_month || !entry_year) {
            return res.status(400).json({
                success: false,
                message: 'Company ID, Entry Month, and Entry Year are required'
            });
        }

        // Validate month range
        if (entry_month < 1 || entry_month > 12) {
            return res.status(400).json({
                success: false,
                message: 'Entry month must be between 1 and 12'
            });
        }

        // Validate year
        const currentYear = new Date().getFullYear();
        if (entry_year < 2000 || entry_year > currentYear + 10) {
            return res.status(400).json({
                success: false,
                message: 'Invalid entry year'
            });
        }

        // Check for duplicate entry
        const isDuplicate = await checkDuplicateEntry(company_id, entry_month, entry_year);
        if (isDuplicate) {
            return res.status(409).json({
                success: false,
                message: 'An entry already exists for this company in the specified month and year'
            });
        }

        // Begin transaction
        await client.query('BEGIN');

        // Insert into monthly_supplier_entries
        const mainQuery = `
            INSERT INTO monthly_supplier_entries (
                company_id, entry_month, entry_year, total_purchase,
                supplier_ontime_delivery_percent, alternate_suppliers_available,
                payment_discipline, price_volatility, geographic_concentration,
                import_dependency_percent, lead_time_variability_days,
                emergency_backup_plan, supplier_financial_stability,
                status, created_by
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
            RETURNING *
        `;

        const mainValues = [
            company_id,
            entry_month,
            entry_year,
            total_purchase || 0,
            supplier_ontime_delivery_percent || 0,
            alternate_suppliers_available || false,
            payment_discipline || null,
            price_volatility || null,
            geographic_concentration || null,
            import_dependency_percent || 0,
            lead_time_variability_days || 0,
            emergency_backup_plan || false,
            supplier_financial_stability || null,
            status || 'Draft',
            created_by || null
        ];

        const mainResult = await client.query(mainQuery, mainValues);
        const supplierEntryId = mainResult.rows[0].supplier_entry_id;

        // Insert supplier transactions if provided
        const insertedTransactions = [];
        const insertedRawMaterialTransactions = [];
        const inventoryUpdates = [];

        if (transactions && transactions.length > 0) {
            const transactionQuery = `
                INSERT INTO supplier_transactions (
                    supplier_entry_id, supplier_id, purchase_value, invoice_date,
                    paid_amount, payment_date, outstanding_amount,
                    delivery_delay, price_change
                ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
                RETURNING *
            `;

            const rawMaterialTransactionQuery = `
                INSERT INTO supplier_raw_material_transactions (
                    transaction_id, raw_material_id, quantity
                ) VALUES ($1, $2, $3)
                RETURNING *
            `;

            for (const transaction of transactions) {
                const {
                    supplier_id,
                    purchase_value,
                    invoice_date,
                    paid_amount,
                    payment_date,
                    outstanding_amount,
                    delivery_delay,
                    price_change,
                    raw_materials = [] // Array of raw material objects with id and quantity
                } = transaction;

                // Validation for required fields
                if (!supplier_id) {
                    throw new Error('Supplier ID is required for each transaction');
                }

                // Check if supplier exists
                const supplierCheck = await client.query(
                    'SELECT supplier_id FROM suppliers_master WHERE supplier_id = $1',
                    [supplier_id]
                );
                if (supplierCheck.rows.length === 0) {
                    throw new Error(`Supplier with ID ${supplier_id} does not exist`);
                }

                // Insert supplier transaction
                const transactionValues = [
                    supplierEntryId,
                    supplier_id,
                    purchase_value || 0,
                    invoice_date || null,
                    paid_amount || 0,
                    payment_date || null,
                    outstanding_amount || 0,
                    delivery_delay || false,
                    price_change || false
                ];

                const transactionResult = await client.query(transactionQuery, transactionValues);
                const insertedTransaction = transactionResult.rows[0];
                insertedTransactions.push(insertedTransaction);

                // Insert raw material transactions if provided
                if (raw_materials && raw_materials.length > 0) {
                    // Validate raw materials
                    for (const rawMaterial of raw_materials) {
                        if (!rawMaterial.raw_material_id) {
                            throw new Error('Raw material ID is required for each raw material');
                        }
                        if (rawMaterial.quantity === undefined || rawMaterial.quantity === null) {
                            throw new Error('Quantity is required for each raw material');
                        }

                        // Check if raw material exists in master table
                        const rawMaterialCheck = await client.query(
                            'SELECT raw_material_id, raw_material_name, hsn_code FROM raw_materials_master WHERE raw_material_id = $1',
                            [rawMaterial.raw_material_id]
                        );

                        if (rawMaterialCheck.rows.length === 0) {
                            throw new Error(`Raw material ID ${rawMaterial.raw_material_id} does not exist in master`);
                        }

                        const rawMaterialValues = [
                            insertedTransaction.transaction_id,
                            rawMaterial.raw_material_id,
                            rawMaterial.quantity || 0
                        ];

                        const rawMaterialResult = await client.query(rawMaterialTransactionQuery, rawMaterialValues);
                        insertedRawMaterialTransactions.push(rawMaterialResult.rows[0]);

                        // Update inventory - add stock
                        // Check if inventory record exists for this company and material
                        const inventoryCheck = await client.query(
                            `SELECT inventory_id, stock_quantity 
                             FROM raw_material_inventory 
                             WHERE company_id = $1 AND material_id = $2`,
                            [company_id, rawMaterial.raw_material_id]
                        );

                        if (inventoryCheck.rows.length > 0) {
                            // Update existing inventory
                            const currentStock = parseFloat(inventoryCheck.rows[0].stock_quantity) || 0;
                            const addQuantity = parseFloat(rawMaterial.quantity) || 0;
                            const newStock = currentStock + addQuantity;

                            const updateInventoryQuery = `
                                UPDATE raw_material_inventory 
                                SET stock_quantity = $1, updated_at = CURRENT_TIMESTAMP
                                WHERE inventory_id = $2
                                RETURNING *
                            `;

                            const updateResult = await client.query(updateInventoryQuery, [
                                newStock,
                                inventoryCheck.rows[0].inventory_id
                            ]);

                            inventoryUpdates.push({
                                material_id: rawMaterial.raw_material_id,
                                old_stock: currentStock,
                                added_quantity: addQuantity,
                                new_stock: newStock,
                                action: 'updated'
                            });
                        } else {
                            // Create new inventory record
                            const materialData = rawMaterialCheck.rows[0];
                            const insertInventoryQuery = `
                                INSERT INTO raw_material_inventory (
                                    company_id, 
                                    material_id, 
                                    raw_material_name, 
                                    hsn_code, 
                                    stock_quantity,
                                    minimum_stock_level
                                ) VALUES ($1, $2, $3, $4, $5, $6)
                                RETURNING *
                            `;

                            const insertResult = await client.query(insertInventoryQuery, [
                                company_id,
                                rawMaterial.raw_material_id,
                                materialData.raw_material_name,
                                materialData.hsn_code,
                                rawMaterial.quantity || 0,
                                0 // Default minimum stock level
                            ]);

                            inventoryUpdates.push({
                                material_id: rawMaterial.raw_material_id,
                                old_stock: 0,
                                added_quantity: rawMaterial.quantity || 0,
                                new_stock: rawMaterial.quantity || 0,
                                action: 'created'
                            });
                        }
                    }
                }
            }
        }

        // Insert creditor ageing if provided
        let insertedAgeing = null;
        if (creditor_ageing) {
            const ageingQuery = `
                INSERT INTO supplier_creditor_ageing (
                    supplier_entry_id, less_than_6m, months_6_to_1_year,
                    years_1_to_2, years_2_to_3, above_3_years,
                    total_creditors_payable
                ) VALUES ($1, $2, $3, $4, $5, $6, $7)
                RETURNING *
            `;

            const {
                less_than_6m,
                months_6_to_1_year,
                years_1_to_2,
                years_2_to_3,
                above_3_years,
                total_creditors_payable
            } = creditor_ageing;

            const ageingValues = [
                supplierEntryId,
                less_than_6m || 0,
                months_6_to_1_year || 0,
                years_1_to_2 || 0,
                years_2_to_3 || 0,
                above_3_years || 0,
                total_creditors_payable || 0
            ];

            const ageingResult = await client.query(ageingQuery, ageingValues);
            insertedAgeing = ageingResult.rows[0];
        }

        // Commit transaction
        await client.query('COMMIT');

        res.status(201).json({
            success: true,
            message: 'Monthly supplier entry created successfully with transactions, raw materials, and ageing',
            data: {
                monthly_entry: mainResult.rows[0],
                transactions: insertedTransactions,
                raw_material_transactions: insertedRawMaterialTransactions,
                creditor_ageing: insertedAgeing,
                inventory_updates: inventoryUpdates // Include inventory updates in response
            }
        });

    } catch (error) {
        // Rollback transaction on error
        await client.query('ROLLBACK');
        
        console.error('Error creating monthly entry:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    } finally {
        client.release(); // Release client back to pool
    }
};

// Get all monthly supplier entries
export const getAllMonthlyEntries = async (req, res) => {
    try {
        const { page = 1, limit = 50, company_id, year, status } = req.query;
        
        let query = `
            SELECT mse.*, 
                   c.company_name as company_name,
                   u.employee_name as created_by_name
            FROM monthly_supplier_entries mse
            LEFT JOIN company c ON mse.company_id = c.company_id
            LEFT JOIN users u ON mse.created_by = u.user_id
            WHERE 1=1
        `;
        
        const values = [];
        let paramCount = 1;
        
        if (company_id) {
            query += ` AND mse.company_id = $${paramCount++}`;
            values.push(company_id);
        }
        
        if (year) {
            query += ` AND mse.entry_year = $${paramCount++}`;
            values.push(year);
        }
        
        if (status) {
            query += ` AND mse.status = $${paramCount++}`;
            values.push(status);
        }
        
        query += ` ORDER BY mse.entry_year DESC, mse.entry_month DESC`;
        
        // Add pagination
        const offset = (page - 1) * limit;
        query += ` LIMIT $${paramCount++} OFFSET $${paramCount++}`;
        values.push(limit, offset);
        
        const result = await pool.query(query, values);
        
        // Get total count
        let countQuery = `SELECT COUNT(*) FROM monthly_supplier_entries WHERE 1=1`;
        const countValues = [];
        let countParamCount = 1;
        
        if (company_id) {
            countQuery += ` AND company_id = $${countParamCount++}`;
            countValues.push(company_id);
        }
        if (year) {
            countQuery += ` AND entry_year = $${countParamCount++}`;
            countValues.push(year);
        }
        if (status) {
            countQuery += ` AND status = $${countParamCount++}`;
            countValues.push(status);
        }
        
        const countResult = await pool.query(countQuery, countValues);
        const total = parseInt(countResult.rows[0].count);

        res.status(200).json({
            success: true,
            count: result.rows.length,
            total: total,
            page: parseInt(page),
            totalPages: Math.ceil(total / limit),
            data: result.rows
        });
    } catch (error) {
        console.error('Error fetching monthly entries:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
};

// Get monthly entry by ID
export const getMonthlyEntryById = async (req, res) => {
    try {
        const { id } = req.params;

        const query = `
            SELECT mse.*, 
                   c.company_name as company_name,
                   u.employee_name as created_by_name
            FROM monthly_supplier_entries mse
            LEFT JOIN company c ON mse.company_id = c.company_id
            LEFT JOIN users u ON mse.created_by = u.user_id
            WHERE mse.supplier_entry_id = $1
        `;
        
        const result = await pool.query(query, [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Monthly supplier entry not found'
            });
        }

        res.status(200).json({
            success: true,
            data: result.rows[0]
        });
    } catch (error) {
        console.error('Error fetching monthly entry:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
};

// Get entries by company and year
export const getEntriesByCompanyAndYear = async (req, res) => {
    try {
        const { companyId, year } = req.params;

        const query = `
            SELECT * FROM monthly_supplier_entries 
            WHERE company_id = $1 AND entry_year = $2
            ORDER BY entry_month ASC
        `;
        
        const result = await pool.query(query, [companyId, year]);

        res.status(200).json({
            success: true,
            count: result.rows.length,
            data: result.rows
        });
    } catch (error) {
        console.error('Error fetching company entries:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
};

// Update monthly entry
export const updateMonthlyEntry = async (req, res) => {
    try {
        const { id } = req.params;
        const {
            company_id,
            entry_month,
            entry_year,
            total_purchase,
            supplier_ontime_delivery_percent,
            alternate_suppliers_available,
            payment_discipline,
            price_volatility,
            geographic_concentration,
            import_dependency_percent,
            lead_time_variability_days,
            emergency_backup_plan,
            supplier_financial_stability,
            status
        } = req.body;

        // Check if entry exists
        const checkQuery = 'SELECT * FROM monthly_supplier_entries WHERE supplier_entry_id = $1';
        const checkResult = await pool.query(checkQuery, [id]);

        if (checkResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Monthly supplier entry not found'
            });
        }

        // Check for duplicate if month/year/company is being changed
        if (company_id && entry_month && entry_year) {
            const isDuplicate = await checkDuplicateEntry(company_id, entry_month, entry_year, id);
            if (isDuplicate) {
                return res.status(409).json({
                    success: false,
                    message: 'An entry already exists for this company in the specified month and year'
                });
            }
        }

        // Build dynamic update query
        const updates = [];
        const values = [];
        let paramCount = 1;

        if (company_id !== undefined) {
            updates.push(`company_id = $${paramCount++}`);
            values.push(company_id);
        }
        if (entry_month !== undefined) {
            updates.push(`entry_month = $${paramCount++}`);
            values.push(entry_month);
        }
        if (entry_year !== undefined) {
            updates.push(`entry_year = $${paramCount++}`);
            values.push(entry_year);
        }
        if (total_purchase !== undefined) {
            updates.push(`total_purchase = $${paramCount++}`);
            values.push(total_purchase);
        }
        if (supplier_ontime_delivery_percent !== undefined) {
            updates.push(`supplier_ontime_delivery_percent = $${paramCount++}`);
            values.push(supplier_ontime_delivery_percent);
        }
        if (alternate_suppliers_available !== undefined) {
            updates.push(`alternate_suppliers_available = $${paramCount++}`);
            values.push(alternate_suppliers_available);
        }
        if (payment_discipline !== undefined) {
            updates.push(`payment_discipline = $${paramCount++}`);
            values.push(payment_discipline);
        }
        if (price_volatility !== undefined) {
            updates.push(`price_volatility = $${paramCount++}`);
            values.push(price_volatility);
        }
        if (geographic_concentration !== undefined) {
            updates.push(`geographic_concentration = $${paramCount++}`);
            values.push(geographic_concentration);
        }
        if (import_dependency_percent !== undefined) {
            updates.push(`import_dependency_percent = $${paramCount++}`);
            values.push(import_dependency_percent);
        }
        if (lead_time_variability_days !== undefined) {
            updates.push(`lead_time_variability_days = $${paramCount++}`);
            values.push(lead_time_variability_days);
        }
        if (emergency_backup_plan !== undefined) {
            updates.push(`emergency_backup_plan = $${paramCount++}`);
            values.push(emergency_backup_plan);
        }
        if (supplier_financial_stability !== undefined) {
            updates.push(`supplier_financial_stability = $${paramCount++}`);
            values.push(supplier_financial_stability);
        }
        if (status !== undefined) {
            updates.push(`status = $${paramCount++}`);
            values.push(status);
        }

        updates.push(`updated_at = CURRENT_TIMESTAMP`);
        
        const query = `
            UPDATE monthly_supplier_entries 
            SET ${updates.join(', ')} 
            WHERE supplier_entry_id = $${paramCount}
            RETURNING *
        `;
        
        values.push(id);
        const result = await pool.query(query, values);

        res.status(200).json({
            success: true,
            message: 'Monthly supplier entry updated successfully',
            data: result.rows[0]
        });
    } catch (error) {
        console.error('Error updating monthly entry:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
};

// Delete monthly entry
export const deleteMonthlyEntry = async (req, res) => {
    try {
        const { id } = req.params;

        // Check if entry exists
        const checkQuery = 'SELECT * FROM monthly_supplier_entries WHERE supplier_entry_id = $1';
        const checkResult = await pool.query(checkQuery, [id]);

        if (checkResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Monthly supplier entry not found'
            });
        }

        const query = 'DELETE FROM monthly_supplier_entries WHERE supplier_entry_id = $1 RETURNING supplier_entry_id';
        const result = await pool.query(query, [id]);

        res.status(200).json({
            success: true,
            message: 'Monthly supplier entry deleted successfully',
            data: { supplier_entry_id: result.rows[0]?.supplier_entry_id }
        });
    } catch (error) {
        console.error('Error deleting monthly entry:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
};

// Get summary statistics by company
export const getCompanySummary = async (req, res) => {
    try {
        const { companyId, year } = req.params;

        const query = `
            SELECT 
                company_id,
                entry_year,
                COUNT(*) as total_entries,
                AVG(total_purchase) as avg_purchase,
                AVG(supplier_ontime_delivery_percent) as avg_ontime_delivery,
                AVG(import_dependency_percent) as avg_import_dependency,
                AVG(lead_time_variability_days) as avg_lead_time,
                SUM(CASE WHEN emergency_backup_plan = true THEN 1 ELSE 0 END) as has_backup_plan,
                SUM(CASE WHEN alternate_suppliers_available = true THEN 1 ELSE 0 END) as has_alternate_suppliers
            FROM monthly_supplier_entries
            WHERE company_id = $1 AND entry_year = $2
            GROUP BY company_id, entry_year
        `;
        
        const result = await pool.query(query, [companyId, year]);

        res.status(200).json({
            success: true,
            data: result.rows[0] || null
        });
    } catch (error) {
        console.error('Error fetching company summary:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
};

// Update entry status (Draft, Submitted, Approved)
export const updateEntryStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        const validStatuses = ['Draft', 'Submitted', 'Approved', 'Rejected'];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid status. Valid statuses are: Draft, Submitted, Approved, Rejected'
            });
        }

        const query = `
            UPDATE monthly_supplier_entries 
            SET status = $1, updated_at = CURRENT_TIMESTAMP
            WHERE supplier_entry_id = $2
            RETURNING *
        `;
        
        const result = await pool.query(query, [status, id]);

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Monthly supplier entry not found'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Entry status updated successfully',
            data: result.rows[0]
        });
    } catch (error) {
        console.error('Error updating entry status:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
};

// get monthly entries by company_id 
export const getMonthlyEntriesByCompanyId = async (req, res) => {
    try {
        const { companyId } = req.params;
        const { year } = req.query;

        let query = `
            SELECT mse.*, 
                   c.company_name as company_name,
                   u.employee_name as created_by_name
            FROM monthly_supplier_entries mse
            LEFT JOIN company c ON mse.company_id = c.company_id
            LEFT JOIN users u ON mse.created_by = u.user_id
            WHERE mse.company_id = $1
        `;
        const values = [companyId];

        if (year) {
            query += ` AND mse.entry_year = $2`;
            values.push(year);
        }

        query += ` ORDER BY mse.entry_year DESC, mse.entry_month DESC`;

        const result = await pool.query(query, values);

        const entryIds = result.rows.map((row) => row.supplier_entry_id);

        if (entryIds.length === 0) {
            return res.status(200).json({
                success: true,
                count: 0,
                data: []
            });
        }

        const [transactionsResult, ageingResult] = await Promise.all([
            pool.query(
                `
                    SELECT st.*, sm.supplier_name
                    FROM supplier_transactions st
                    LEFT JOIN suppliers_master sm ON st.supplier_id = sm.supplier_id
                    WHERE st.supplier_entry_id = ANY($1::int[])
                    ORDER BY st.created_at ASC
                `,
                [entryIds]
            ),
            pool.query(
                `
                    SELECT *
                    FROM supplier_creditor_ageing
                    WHERE supplier_entry_id = ANY($1::int[])
                `,
                [entryIds]
            )
        ]);

        const transactionsByEntryId = transactionsResult.rows.reduce((accumulator, transaction) => {
            if (!accumulator[transaction.supplier_entry_id]) {
                accumulator[transaction.supplier_entry_id] = [];
            }
            accumulator[transaction.supplier_entry_id].push(transaction);
            return accumulator;
        }, {});

        const ageingByEntryId = ageingResult.rows.reduce((accumulator, ageingRow) => {
            accumulator[ageingRow.supplier_entry_id] = ageingRow;
            return accumulator;
        }, {});

        const data = result.rows.map((entry) => ({
            ...entry,
            transactions: transactionsByEntryId[entry.supplier_entry_id] || [],
            creditor_ageing: ageingByEntryId[entry.supplier_entry_id] || null
        }));

        res.status(200).json({
            success: true,
            count: data.length,
            data
        });
    }
    catch (error) {
        console.error('Error fetching monthly entries by company ID:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
};