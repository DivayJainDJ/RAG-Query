import { Pinecone } from '@pinecone-database/pinecone';
import * as dotenv from 'dotenv';
dotenv.config();

async function test() {
    const pc = new Pinecone({ apiKey: process.env.PINECONE_API_KEY });
    
    try {
        const list = await pc.listIndexes();
        console.log("--- PINECONE DIAGNOSTIC ---");
        console.log("Your API Key is valid.");
        console.log("Available Index Names in your project:");
        list.indexes.forEach(idx => console.log(` - ${idx.name} (${idx.dimension} dimensions)`));
        console.log("---------------------------");
    } catch (err) {
        console.error("❌ API Key Error:", err.message);
    }
}
test(); 