const { eq,sql } = require('drizzle-orm')
const db = require('../db/index')
const { productsTable } = require('../models/schema')


exports.getAllProducts = async (req, res) => {
    // Support fetching all products when ?all=true is provided (use with caution)
    const all = req.query.all === 'true' || req.query.all === '1';
    if (all) {
        const products = await db.select().from(productsTable);
        return res.json({ all: true, count: products.length, data: products });
    }

    // Pagination
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.max(1, parseInt(req.query.limit) || 10);
    const offset = (page - 1) * limit;
    const countResult = await db.select({ count: sql`count(*)` }).from(productsTable)


    const totalItems = parseInt(countResult[0].count)
    const totalPages = Math.ceil(totalItems / limit)

    const products = await db.select().from(productsTable).limit(limit).offset(offset)
    return res.json({ data: products, pagination: { currentPage: page, pageSize: limit, totalItems, totalPages } })
}

exports.getProductById = async (req, res) => {
    const id = req.params.id
    const [product] = await db.select().from(productsTable).where(eq(productsTable.id, id))
    return res.json(product)
}

exports.updateProductById = async (req, res) => {
    const id = req.params.id;
    const { name, description, unitPrice, salingPrice } = req.body

    try {
        // ensure product exists
        const [existing] = await db.select().from(productsTable).where(eq(productsTable.id, id));
        if (!existing) return res.status(404).json({ error: 'Product not found' });

        // at least one field required
        if (name === undefined && description === undefined && unitPrice === undefined && salingPrice === undefined
        ) {
            return res.status(400).json({ error: 'No fields provided to update' });
        }

        const updateData = {};
        if (name !== undefined) updateData.name = name;
        if (description !== undefined) updateData.description = description;
        if (unitPrice !== undefined) updateData.unitPrice = unitPrice;
        if (salingPrice !== undefined) updateData.salingPrice = salingPrice;

        const [updated] = await db.update(productsTable).set(updateData).where(eq(productsTable.id, id)).returning();

        return res.json({ success: true, product: updated });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ error: 'Something went wrong' });
    }
}

exports.createProduct = async (req, res) => {
    const data = req.body
    const { name, description, unitPrice,salingPrice } = data
    const result = await db.insert(productsTable).values({ name, description, unitPrice,salingPrice }).returning({ id: productsTable.id })
    return res.status(201).json({ success: `product added to list`, id: result.id })
}

exports.deleteProduct = async (req, res) => {
    const id = req.params.id
    const result = await db.delete().from(productsTable).where(eq(productsTable.id, id))
    return res.json({ success: `product with id ${id} deleted` })
}
