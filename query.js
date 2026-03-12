import { PDFLoader } from '@langchain/community/document_loaders/fs/pdf';
import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters';
import { GoogleGenerativeAIEmbeddings } from '@langchain/google-genai';
import { Pinecone } from '@pinecone-database/pinecone';
import * as dotenv from 'dotenv';

dotenv.config();

async function run() {
    try {
        console.log("📂 1. Reading PDF...");
        const loader = new PDFLoader("./Node.pdf");
        const docs = await loader.load();

        console.log("✂️ 2. Splitting text...");
        const splitter = new RecursiveCharacterTextSplitter({ chunkSize: 1000, chunkOverlap: 200 });
        const chunks = await splitter.splitDocuments(docs);
        
        // Filter out empty ones just in case
        const validChunks = chunks.filter(c => c.pageContent.trim().length > 10);
        console.log(`✅ 3. Processing ${validChunks.length} chunks...`);

        const embeddings = new GoogleGenerativeAIEmbeddings({ model: "gemini-embedding-001" });
        const pc = new Pinecone({ apiKey: process.env.PINECONE_API_KEY });
        const index = pc.Index(process.env.PINECONE_INDEX_NAME);

        console.log("🧬 4. Generating Embeddings and Preparing Records...");
        
        const vectors = [];
        for (let i = 0; i < validChunks.length; i++) {
            const embedding = await embeddings.embedQuery(validChunks[i].pageContent);
            
            vectors.push({
                id: `vec_${i}`, // Manual unique ID
                values: embedding,
                metadata: {
                    text: validChunks[i].pageContent, // Storing text in metadata for RAG
                }
            });

            // Progress log every 50 chunks
            if (i % 50 === 0) console.log(`   Processed ${i}/${validChunks.length}...`);
        }

        console.log("📤 5. Upserting to Pinecone...");
        // Pinecone recommends batches of 100
        for (let i = 0; i < vectors.length; i += 100) {
            const batch = vectors.slice(i, i + 100);
            await index.upsert(batch);
        }

        console.log("🚀 6. SUCCESS! Your index is now populated.");

    } catch (err) {
        console.error("❌ ERROR:", err.message);
    }
}

run();