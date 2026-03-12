import { Pinecone } from '@pinecone-database/pinecone';
import * as dotenv from 'dotenv';
dotenv.config();

async function checkDatabase() {
    try {
        const pc = new Pinecone({ apiKey: process.env.PINECONE_API_KEY });
        const indexName = process.env.PINECONE_INDEX_NAME;
        const index = pc.Index(indexName);

        console.log(`Checking index: ${indexName}...`);
        const stats = await index.describeIndexStats();
        
        // In the latest SDK, the count is usually in totalRecordCount
        const count = stats.totalRecordCount || 0;
        
        console.log("-------------------------------------------");
        console.log(`📊 Total Vectors Found: ${count}`);
        console.log("-------------------------------------------");

        if (count > 0) {
            console.log("✅ SUCCESS: Your data is in the cloud. Run 'node query.js' now!");
        } else {
            console.log("❌ EMPTY: Your index has 0 vectors. You MUST run 'node indexing.js' first.");
        }
    } catch (error) {
        console.error("❌ CONNECTION ERROR:", error.message);
    }
}

checkDatabase();