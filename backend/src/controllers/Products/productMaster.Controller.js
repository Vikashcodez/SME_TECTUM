import pool from '../../config/database.js';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ============ MULTER CONFIGURATION FOR IMAGE UPLOAD ============

// Ensure upload directory exists
const uploadDir = path.join(__dirname, '../../uploads/products');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

// Configure storage
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const ext = path.extname(file.originalname);
        cb(null, `product-${uniqueSuffix}${ext}`);
    }
});

// File filter for images
const fileFilter = (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error('Only image files are allowed'), false);
    }
};

// Create multer upload instance
export const upload = multer({
    storage: storage,
    limits: {
        fileSize: 5 * 1024 * 1024 // 5MB limit
    },
    fileFilter: fileFilter
}).array('product_images', 10); // Max 10 images

// ============ CREATE PRODUCT ============

export const createProduct = async (req, res) => {
    try {
        const { company_id, product_name, product_description, hsn_code } = req.body;
        
        // Validation
        if (!company_id) {
            return res.status(400).json({
                success: false,
                message: 'Company ID is required'
            });
        }

        if (!product_name) {
            return res.status(400).json({
                success: false,
                message: 'Product name is required'
            });
        }

        // Check if company exists
        const companyCheck = await pool.query(
            `SELECT company_id FROM company WHERE company_id = $1`,
            [company_id]
        );
        
        if (companyCheck.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Company not found'
            });
        }

        // Check if product with same name exists for this company
        const productCheck = await pool.query(
            `SELECT product_id FROM products_master 
             WHERE product_name ILIKE $1 AND company_id = $2`,
            [product_name, company_id]
        );
        
        if (productCheck.rows.length > 0) {
            return res.status(409).json({
                success: false,
                message: 'Product with this name already exists for this company'
            });
        }

        // Handle image uploads
        let imageUrls = [];
        if (req.files && req.files.length > 0) {
            imageUrls = req.files.map(file => {
                return `/uploads/products/${file.filename}`;
            });
        }

        // Insert product
        const result = await pool.query(
            `INSERT INTO products_master 
             (company_id, product_name, product_description, product_images, hsn_code)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING product_id, company_id, product_name, product_description, 
                       product_images, hsn_code, created_at, updated_at`,
            [company_id, product_name, product_description || null, JSON.stringify(imageUrls), hsn_code || null]
        );

        res.status(201).json({
            success: true,
            message: 'Product created successfully',
            data: {
                ...result.rows[0],
                product_images: imageUrls
            }
        });

    } catch (error) {
        console.error('Error creating product:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create product',
            error: error.message
        });
    }
};

// ============ GET ALL PRODUCTS ============

export const getAllProducts = async (req, res) => {
    try {
        const { company_id, search } = req.query;
        
        let query = `
            SELECT 
                pm.product_id,
                pm.company_id,
                pm.product_name,
                pm.product_description,
                pm.product_images,
                pm.hsn_code,
                pm.created_at,
                pm.updated_at,
                c.company_name,
                COUNT(DISTINCT pi.inventory_id) as total_inventory
            FROM products_master pm
            LEFT JOIN company c ON pm.company_id = c.company_id
            LEFT JOIN product_inventory pi ON pm.product_id = pi.product_id
            WHERE 1=1
        `;
        
        const params = [];
        let paramCount = 1;
        
        // Filter by company
        if (company_id) {
            query += ` AND pm.company_id = $${paramCount}`;
            params.push(company_id);
            paramCount++;
        }
        
        // Search by product name or description
        if (search) {
            query += ` AND (pm.product_name ILIKE $${paramCount} OR pm.product_description ILIKE $${paramCount})`;
            params.push(`%${search}%`);
            paramCount++;
        }
        
        query += ` GROUP BY pm.product_id, pm.company_id, pm.product_name, pm.product_description, 
                          pm.product_images, pm.hsn_code, pm.created_at, pm.updated_at, c.company_name
                   ORDER BY pm.product_id DESC`;
        
        const result = await pool.query(query, params);
        
        // Parse JSON images for each product
        const products = result.rows.map(product => ({
            ...product,
            product_images: product.product_images || []
        }));
        
        res.status(200).json({
            success: true,
            data: products,
            count: products.length,
            timestamp: new Date().toISOString()
        });
        
    } catch (error) {
        console.error('Error fetching products:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch products',
            error: error.message
        });
    }
};

// ============ GET PRODUCT BY ID ============

export const getProductById = async (req, res) => {
    try {
        const { id } = req.params;
        
        const result = await pool.query(
            `SELECT 
                pm.product_id,
                pm.company_id,
                pm.product_name,
                pm.product_description,
                pm.product_images,
                pm.hsn_code,
                pm.created_at,
                pm.updated_at,
                c.company_name,
                c.company_code
             FROM products_master pm
             LEFT JOIN company c ON pm.company_id = c.company_id
             WHERE pm.product_id = $1`,
            [id]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }
        
        const product = {
            ...result.rows[0],
            product_images: result.rows[0].product_images || []
        };
        
        res.status(200).json({
            success: true,
            data: product
        });
        
    } catch (error) {
        console.error('Error fetching product:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch product',
            error: error.message
        });
    }
};

// ============ UPDATE PRODUCT ============

export const updateProduct = async (req, res) => {
    try {
        const { id } = req.params;
        const { company_id, product_name, product_description, hsn_code, existing_images } = req.body;
        
        // Check if product exists
        const productCheck = await pool.query(
            `SELECT product_id, product_images FROM products_master WHERE product_id = $1`,
            [id]
        );
        
        if (productCheck.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }
        
        // Check if another product with same name exists
        if (product_name) {
            const duplicateCheck = await pool.query(
                `SELECT product_id FROM products_master 
                 WHERE product_name ILIKE $1 AND company_id = $2 AND product_id != $3`,
                [product_name, company_id || productCheck.rows[0].company_id, id]
            );
            
            if (duplicateCheck.rows.length > 0) {
                return res.status(409).json({
                    success: false,
                    message: 'Another product with this name already exists'
                });
            }
        }
        
        // Handle image updates
        let imageUrls = [];
        
        // Get existing images from request or database
        if (existing_images) {
            try {
                imageUrls = typeof existing_images === 'string' 
                    ? JSON.parse(existing_images) 
                    : existing_images;
            } catch (e) {
                imageUrls = [];
            }
        } else {
            // Keep existing images if no new ones uploaded
            const existingProduct = await pool.query(
                `SELECT product_images FROM products_master WHERE product_id = $1`,
                [id]
            );
            imageUrls = existingProduct.rows[0].product_images || [];
        }
        
        // Add new images from upload
        if (req.files && req.files.length > 0) {
            const newImages = req.files.map(file => `/uploads/products/${file.filename}`);
            imageUrls = [...imageUrls, ...newImages];
        }
        
        // Build update query
        const updates = [];
        const values = [];
        let paramCount = 1;
        
        if (company_id) {
            updates.push(`company_id = $${paramCount}`);
            values.push(company_id);
            paramCount++;
        }
        
        if (product_name) {
            updates.push(`product_name = $${paramCount}`);
            values.push(product_name);
            paramCount++;
        }
        
        if (product_description !== undefined) {
            updates.push(`product_description = $${paramCount}`);
            values.push(product_description || null);
            paramCount++;
        }
        
        if (hsn_code !== undefined) {
            updates.push(`hsn_code = $${paramCount}`);
            values.push(hsn_code || null);
            paramCount++;
        }
        
        if (imageUrls.length > 0) {
            updates.push(`product_images = $${paramCount}`);
            values.push(JSON.stringify(imageUrls));
            paramCount++;
        }
        
        // Always update updated_at
        updates.push(`updated_at = CURRENT_TIMESTAMP`);
        
        if (updates.length === 1) { // Only updated_at was added
            return res.status(400).json({
                success: false,
                message: 'No fields to update'
            });
        }
        
        values.push(id);
        
        const query = `
            UPDATE products_master 
            SET ${updates.join(', ')}
            WHERE product_id = $${paramCount}
            RETURNING product_id, company_id, product_name, product_description, 
                      product_images, hsn_code, created_at, updated_at
        `;
        
        const result = await pool.query(query, values);
        
        res.status(200).json({
            success: true,
            message: 'Product updated successfully',
            data: {
                ...result.rows[0],
                product_images: imageUrls
            }
        });
        
    } catch (error) {
        console.error('Error updating product:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update product',
            error: error.message
        });
    }
};

// ============ DELETE PRODUCT ============

export const deleteProduct = async (req, res) => {
    try {
        const { id } = req.params;
        
        // Check if product exists and get images
        const productCheck = await pool.query(
            `SELECT product_id, product_images FROM products_master WHERE product_id = $1`,
            [id]
        );
        
        if (productCheck.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }
        
        // Delete associated images from filesystem
        const images = productCheck.rows[0].product_images || [];
        if (Array.isArray(images) && images.length > 0) {
            images.forEach(imagePath => {
                const fullPath = path.join(__dirname, '../..', imagePath);
                if (fs.existsSync(fullPath)) {
                    try {
                        fs.unlinkSync(fullPath);
                    } catch (err) {
                        console.error('Error deleting image file:', err);
                    }
                }
            });
        }
        
        // Delete product (cascade will handle inventory)
        await pool.query(
            `DELETE FROM products_master WHERE product_id = $1`,
            [id]
        );
        
        res.status(200).json({
            success: true,
            message: 'Product deleted successfully',
            deletedImages: images.length
        });
        
    } catch (error) {
        console.error('Error deleting product:', error);
        
        // Check for foreign key constraint violation
        if (error.code === '23503') {
            return res.status(409).json({
                success: false,
                message: 'Cannot delete product as it is referenced in other tables',
                error: error.message
            });
        }
        
        res.status(500).json({
            success: false,
            message: 'Failed to delete product',
            error: error.message
        });
    }
};

// ============ DELETE PRODUCT IMAGE ============

export const deleteProductImage = async (req, res) => {
    try {
        const { id } = req.params;
        const { imageIndex } = req.body;
        
        if (imageIndex === undefined) {
            return res.status(400).json({
                success: false,
                message: 'Image index is required'
            });
        }
        
        // Get product images
        const productCheck = await pool.query(
            `SELECT product_images FROM products_master WHERE product_id = $1`,
            [id]
        );
        
        if (productCheck.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }
        
        let images = productCheck.rows[0].product_images || [];
        
        if (imageIndex >= images.length) {
            return res.status(400).json({
                success: false,
                message: 'Invalid image index'
            });
        }
        
        // Delete image file
        const imagePath = images[imageIndex];
        const fullPath = path.join(__dirname, '../..', imagePath);
        if (fs.existsSync(fullPath)) {
            try {
                fs.unlinkSync(fullPath);
            } catch (err) {
                console.error('Error deleting image file:', err);
            }
        }
        
        // Remove image from array
        images.splice(imageIndex, 1);
        
        // Update product
        await pool.query(
            `UPDATE products_master 
             SET product_images = $1, updated_at = CURRENT_TIMESTAMP
             WHERE product_id = $2`,
            [JSON.stringify(images), id]
        );
        
        res.status(200).json({
            success: true,
            message: 'Image deleted successfully',
            remainingImages: images.length
        });
        
    } catch (error) {
        console.error('Error deleting product image:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete image',
            error: error.message
        });
    }
};

// ============ BULK DELETE PRODUCTS ============

export const bulkDeleteProducts = async (req, res) => {
    try {
        const { ids } = req.body;
        
        if (!ids || !Array.isArray(ids) || ids.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Please provide an array of product IDs to delete'
            });
        }
        
        // Get all product images before deletion
        const products = await pool.query(
            `SELECT product_id, product_images FROM products_master 
             WHERE product_id = ANY($1::int[])`,
            [ids]
        );
        
        // Delete images from filesystem
        products.rows.forEach(product => {
            const images = product.product_images || [];
            if (Array.isArray(images)) {
                images.forEach(imagePath => {
                    const fullPath = path.join(__dirname, '../..', imagePath);
                    if (fs.existsSync(fullPath)) {
                        try {
                            fs.unlinkSync(fullPath);
                        } catch (err) {
                            console.error('Error deleting image file:', err);
                        }
                    }
                });
            }
        });
        
        // Delete products
        const placeholders = ids.map((_, index) => `$${index + 1}`).join(', ');
        const result = await pool.query(
            `DELETE FROM products_master 
             WHERE product_id IN (${placeholders})
             RETURNING product_id`,
            ids
        );
        
        res.status(200).json({
            success: true,
            message: `${result.rows.length} products deleted successfully`,
            deletedCount: result.rows.length,
            deletedIds: result.rows.map(row => row.product_id)
        });
        
    } catch (error) {
        console.error('Error bulk deleting products:', error);
        
        if (error.code === '23503') {
            return res.status(409).json({
                success: false,
                message: 'Some products cannot be deleted as they are referenced in other tables',
                error: error.message
            });
        }
        
        res.status(500).json({
            success: false,
            message: 'Failed to bulk delete products',
            error: error.message
        });
    }
};