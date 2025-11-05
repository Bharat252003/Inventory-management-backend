// const { eq } = require("drizzle-orm");
// const db = require("../db/index");
// const { purchaseMaster, purchaseDetails, productsTable } = require("../models/schema");

// exports.getAllPurchases = async (req, res) => {
//   try {
//     const purchases = await db.select({
//       purchaseId: purchaseMaster.id,
//       supplier: purchaseMaster.supplierName,
//       date: purchaseMaster.purchaseDate,
//       total: purchaseMaster.totalAmount,
//       productName: productsTable.name,
//       quantity: purchaseDetails.quantity,
//       unitPrice: purchaseDetails.unitPrice
//     })
//     .from(purchaseMaster)
//     .innerJoin(purchaseDetails, eq(purchaseDetails.purchaseId, purchaseMaster.id))
//     .innerJoin(productsTable, eq(purchaseDetails.productId, productsTable.id));

//     return res.json(purchases);
//   } catch (error) {
//     return res.status(500).json({ error: error.message });
//   }
// };

// exports.getProducById = async (req,res)=>{
//     const id = req.params.id
//     const [purchase] = await db.select({
//       purchaseId: purchaseMaster.id,
//       supplier: purchaseMaster.supplierName,
//       date: purchaseMaster.purchaseDate,
//       total: purchaseMaster.totalAmount,
//       productName: productsTable.name,
//       quantity: purchaseDetails.quantity,
//       unitPrice: purchaseDetails.unitPrice
//     })
//     .from(purchaseMaster).where(eq(purchaseMaster.id,id))
//     .innerJoin(purchaseDetails, eq(purchaseDetails.purchaseId, purchaseMaster.id))
//     .innerJoin(productsTable, eq(purchaseDetails.productId, productsTable.id));
//     return res.json(purchase)
// }

// exports.createPurchase = async (req, res) => {
//   try {
//     const { supplierName, purchaseDate, products } = req.body;

//     // 1) calculate total amount
//     const totalAmount = products.reduce((sum, p) => sum + p.quantity * p.unitPrice, 0);

//     // 2) Insert into master table
//     const [master] = await db.insert(purchaseMaster)
//       .values({ supplierName, purchaseDate, totalAmount })
//       .returning({ id: purchaseMaster.id });

//     // 3) Insert all product rows
//     const detailRows = products.map(p => ({
//       purchaseId: master.id,
//       productId: p.productId,
//       quantity: p.quantity,
//       unitPrice: p.unitPrice
//     }));

//     await db.insert(purchaseDetails).values(detailRows);

//     return res.status(201).json({ success: "Purchase added", purchaseId: master.id });

//   } catch (error) {
//     return res.status(500).json({ error: error.message });
//   }
// };


// exports.deleteProduct = async (req,res)=>{
//     const id= req.params.id
//     const result = await db.delete().from(purchaseMasterTable).where(eq(purchaseMasterTable.id,id))
//     return res.json({success: `product with id ${id} deleted`})
// }











const { sql, eq } = require("drizzle-orm");
const db = require("../db/index");


const {
  purchaseMasterTable,
  purchaseDetailsTable,
  stockTable,
  productsTable
} = require("../models/schema");
const { date } = require("drizzle-orm/mysql-core");

// CREATE PURCHASE
exports.createPurchase = async (req, res) => {
  const { supplierName, invoiceNumber, items, purchaseDate } = req.body;
  // const purchaseDateObj = new Date(purchaseDate);
  console.log("purchaseDate value:", purchaseDate)
  console.log("Converted Date:", new Date(purchaseDate))
  try {
    const [purchase] = await db.insert(purchaseMasterTable)
      .values({ supplierName, invoiceNumber, purchaseDate: new Date(purchaseDate) })
      .returning({ id: purchaseMasterTable.id });

    const purchaseId = purchase.id;

    for (const item of items) {
      const { productId, quantity, unitPrice } = item;
      const totalAmount = quantity * unitPrice;

      await db.insert(purchaseDetailsTable)
        .values({ purchaseId, productId, quantity, unitPrice, totalAmount });

      // Update stock (increase)
      const [existingStock] = await db.select().from(stockTable)
        .where(eq(stockTable.productId, productId));

      if (existingStock) {
        await db.update(stockTable)
          .set({ purchasedQuantity: existingStock.purchasedQuantity + quantity })
          .where(eq(stockTable.productId, productId));
      } else {
        await db.insert(stockTable)
          .values({ productId, quantity });
      }
    }

    return res.status(201).json({ success: "Purchase recorded", purchaseId });

  } catch (err) {
    console.log(err);
    return res.status(500).json({ error: `Something went wrong, ${err.message}` });
  }
};


exports.getPurchaseById = async (req, res) => {
  const purchaseId = req.params.id;

  try {
    const [purchase] = await db.select().from(purchaseMasterTable)
      .where(eq(purchaseMasterTable.id, purchaseId));

    if (!purchase) return res.status(404).json({ error: "Purchase not found" });

    const details = await db
      .select({
        productName: productsTable.name,
        quantity: purchaseDetailsTable.quantity,
        unitPrice: purchaseDetailsTable.unitPrice,
        totalAmount: purchaseDetailsTable.totalAmount
      })
      .from(purchaseDetailsTable)
      .leftJoin(productsTable, eq(purchaseDetailsTable.productId, productsTable.id))
      .where(eq(purchaseDetailsTable.purchaseId, purchaseId));

    return res.json({ ...purchase, items: details });

  } catch (err) {
    console.log(err);
    return res.status(500).json({ error: "Something went wrong" });
  }
};


exports.getAllPurchases = async (req, res) => {
  // Pagination support
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.max(1, parseInt(req.query.limit) || 10);
  const offset = (page - 1) * limit;

  const countResult = await db.select({ count: sql`count(*)` }).from(purchaseMasterTable)


  const totalItems = parseInt(countResult[0].count)
  const totalPages = Math.ceil(totalItems / limit)

  const purchases = await db.select().from(purchaseMasterTable).limit(limit).offset(offset);
  return res.json({ data: purchases, pagination: { currentPage: page, pageSize: limit, totalItems, totalPages } });
};
