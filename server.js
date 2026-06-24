const express = require('express');
const { MongoClient, ObjectId } = require('mongodb');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/codevector';
const DB_NAME = 'codevector';
const COLLECTION_NAME = 'products';

app.use(cors());
app.use(express.json());
app.use(express.static('public')); // Serves frontend files from the 'public' folder

let productsCollection = null;

// Connect to MongoDB Database
async function connectDB() {
  try {
    const client = new MongoClient(MONGO_URI);
    await client.connect();
    const db = client.db(DB_NAME);
    productsCollection = db.collection(COLLECTION_NAME);
    console.log(`Connected to database: ${DB_NAME}`);
  } catch (error) {
    console.error('MongoDB Connection Error:', error);
    process.exit(1);
  }
}

// Cursor serialization helper

// Convert a product object into a Base64 cursor string
function serializeCursor(product) {
  if (!product) return null;
  
  const cursorObj = {
    created_at: product.created_at.toISOString(),
    id: product._id.toString()
  };
  
  return Buffer.from(JSON.stringify(cursorObj)).toString('base64');
}

// Convert a Base64 cursor string back into database query parameters
function deserializeCursor(cursorStr) {
  if (!cursorStr) return null;
  try {
    const jsonStr = Buffer.from(cursorStr, 'base64').toString('utf8');
    const obj = JSON.parse(jsonStr);
    return {
      created_at: new Date(obj.created_at),
      id: new ObjectId(obj.id)
    };
  } catch (err) {
    return null; // Ignore invalid cursor strings
  }
}

// GET /api/products: Fetch products with cursor-based pagination

app.get('/api/products', async (req, res) => {
  try {
    if (!productsCollection) {
      return res.status(500).json({ error: 'Database not connected' });
    }

    // Read query parameters
    const limit = Math.min(parseInt(req.query.limit) || 50, 100);
    const category = req.query.category || null;
    const cursorStr = req.query.cursor || null;

    // Build the query object
    const query = {};

    // Filter by Category
    if (category) {
      query.category = category;
    }

    // Paginate using Cursor
    if (cursorStr) {
      const cursor = deserializeCursor(cursorStr);
      if (cursor) {
        // Query logic:
        // Return products where:
        // (created_at < cursor.created_at)
        // OR
        // (created_at == cursor.created_at AND _id < cursor.id)
        query.$or = [
          { created_at: { $lt: cursor.created_at } },
          { 
            created_at: cursor.created_at, 
            _id: { $lt: cursor.id } 
          }
        ];
      }
    }

    // Optimization: Fetch limit + 1 items.
    // If we get back limit + 1 items, we know there is a next page.
    const itemsToFetch = limit + 1;
    const startTime = Date.now();

    // Query MongoDB using sorting indexes
    const products = await productsCollection
      .find(query)
      .sort({ created_at: -1, _id: -1 }) // Newest first sorting
      .limit(itemsToFetch)
      .toArray();

    const queryDurationMs = Date.now() - startTime;

    // Check if next page exists
    const hasNextPage = products.length > limit;
    
    // Slice down to requested limit if there is an extra element
    const paginatedProducts = hasNextPage ? products.slice(0, limit) : products;
    
    // Generate cursor for the next page
    const nextCursor = hasNextPage 
      ? serializeCursor(paginatedProducts[paginatedProducts.length - 1]) 
      : null;

    // Respond with clean JSON structure
    res.json({
      products: paginatedProducts,
      next_cursor: nextCursor,
      has_next: hasNextPage,
      count: paginatedProducts.length,
      debug: {
        query_duration_ms: queryDurationMs
      }
    });

  } catch (error) {
    console.error('Error fetching products:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET /api/categories: Fetch list of unique categories
app.get('/api/categories', async (req, res) => {
  try {
    if (!productsCollection) {
      return res.status(500).json({ error: 'Database not connected' });
    }
    const categories = await productsCollection.distinct('category');
    res.json({ categories });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/products/simulate-insert: Simulate background activity by inserting 50 items
app.post('/api/products/simulate-insert', async (req, res) => {
  try {
    if (!productsCollection) {
      return res.status(500).json({ error: 'Database not connected' });
    }

    const categories = ['Electronics', 'Clothing & Apparel', 'Home & Kitchen', 'Books & Stationery', 'Sports & Outdoors'];
    const insertedProducts = [];
    const now = new Date();

    for (let i = 0; i < 50; i++) {
      const category = categories[Math.floor(Math.random() * categories.length)];
      const price = parseFloat((Math.random() * 900 + 10).toFixed(2));
      const randomIndex = Math.floor(Math.random() * 100000);
      const createdAt = new Date(now.getTime() + i * 10); // Slightly spaced out

      insertedProducts.push({
        name: `Live Product ${randomIndex}`,
        category: category,
        price: price,
        created_at: createdAt,
        updated_at: createdAt
      });
    }

    await productsCollection.insertMany(insertedProducts);
    res.json({ success: true, count: 50 });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

async function startServer() {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`Server started on http://localhost:${PORT}`);
  });
}

startServer();
