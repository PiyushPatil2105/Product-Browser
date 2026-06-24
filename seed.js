const { MongoClient } = require('mongodb');
require('dotenv').config();

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/codevector';
const DB_NAME = 'codevector';
const COLLECTION_NAME = 'products';

const CATEGORIES = [
  'Electronics',
  'Clothing & Apparel',
  'Home & Kitchen',
  'Books & Stationery',
  'Sports & Outdoors',
  'Beauty & Personal Care',
  'Automotive',
  'Toys & Games',
  'Health & Wellness',
  'Office Supplies'
];

async function seedDatabase() {
  const client = new MongoClient(MONGO_URI);

  try {
    console.log('Connecting to MongoDB...');
    await client.connect();
    console.log('Connected!');

    const db = client.db(DB_NAME);
    const collection = db.collection(COLLECTION_NAME);

    // Drop old collection if it exists to ensure a clean seeding run
    console.log(`Clearing collection '${COLLECTION_NAME}'...`);
    try {
      await collection.drop();
      console.log('Old collection dropped.');
    } catch (err) {
      if (err.codeName === 'NamespaceNotFound') {
        console.log('Collection does not exist, creating new one.');
      } else {
        throw err;
      }
    }

    // Create compound indexes for pagination optimization

    console.log('Building compound indexes for O(1) query pagination...');
    await collection.createIndex({ created_at: -1, _id: -1 });
    await collection.createIndex({ category: 1, created_at: -1, _id: -1 });
    console.log('Indexes created successfully!');

    // Seeding configuration

    const totalProducts = 200000;
    const batchSize = 20000;
    const baseTime = Date.now();

    console.log(`Generating and inserting ${totalProducts} mock products in batches of ${batchSize}...`);
    const startTime = Date.now();

    for (let i = 0; i < totalProducts; i += batchSize) {
      const productsBatch = [];
      
      for (let j = 0; j < batchSize; j++) {
        const productIndex = i + j;
        if (productIndex >= totalProducts) break;

        // Space creation times 1 minute apart going back in time
        const createdAt = new Date(baseTime - productIndex * 60 * 1000);
        
        // Pick category deterministically
        const category = CATEGORIES[productIndex % CATEGORIES.length];
        
        // Random price between $5.00 and $1200.00
        const price = parseFloat((Math.random() * 1195 + 5).toFixed(2));

        productsBatch.push({
          name: `Product Premium ${totalProducts - productIndex}`,
          category: category,
          price: price,
          created_at: createdAt,
          updated_at: createdAt
        });
      }

      if (productsBatch.length > 0) {
        // insertMany is significantly faster than insertOne in a loop!
        await collection.insertMany(productsBatch);
        const progressCount = Math.min(i + batchSize, totalProducts);
        console.log(`Seeded ${progressCount}/${totalProducts} products...`);
      }
    }

    const durationSeconds = ((Date.now() - startTime) / 1000).toFixed(2);
    console.log(`\nSuccess! Seeded database in ${durationSeconds} seconds.`);
    
    const finalCount = await collection.countDocuments();
    console.log(`Total products in database: ${finalCount}`);

  } catch (error) {
    console.error('Seeding process crashed:', error);
  } finally {
    await client.close();
    console.log('MongoDB connection closed.');
  }
}

seedDatabase();
