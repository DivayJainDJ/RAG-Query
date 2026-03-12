import { PDFLoader } from '@langchain/community/document_loaders/fs/pdf';
import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters';
import { GoogleGenerativeAIEmbeddings } from '@langchain/google-genai';
import { Pinecone } from '@pinecone-database/pinecone';
import { PineconeStore } from '@langchain/pinecone';
import * as dotenv from 'dotenv';

dotenv.config();

async function run() {
    try {
        console.log("📂 1. Reading ./Node.pdf...");
        const loader = new PDFLoader("./Node.pdf");
        const docs = await loader.load();

        console.log("✂️ 2. Splitting and Filtering text...");
        const splitter = new RecursiveCharacterTextSplitter({ 
            chunkSize: 1000, 
            chunkOverlap: 200 
        });
        
        const rawChunks = await splitter.splitDocuments(docs);

        // EXTRA PROTECTIVE STEP: 
        // We filter out any chunks that are just empty spaces or very short
        const finalChunks = rawChunks.filter(chunk => {
            const cleanContent = chunk.pageContent.replace(/\s+/g, ' ').trim();
            return cleanContent.length > 20; // Only keep chunks with 20+ characters
        });

        console.log(`✅ 3. Created ${finalChunks.length} valid text chunks.`);

        if (finalChunks.length === 0) {
            console.error("❌ ERROR: No readable text found. The PDF might be an image.");
            return;
        }

        console.log("🧬 4. Initializing Google Embeddings...");
        const embeddings = new GoogleGenerativeAIEmbeddings({ 
            model: "gemini-embedding-001" 
        });

        const pc = new Pinecone({ apiKey: process.env.PINECONE_API_KEY });
        const index = pc.Index(process.env.PINECONE_INDEX_NAME);

        console.log("📤 5. Uploading to Pinecone (this may take a moment)...");
        await PineconeStore.fromDocuments(finalChunks, embeddings, {
            pineconeIndex: index,
            textKey: "text",
        });

        console.log("🚀 6. SUCCESS! Your data is indexed. Now run 'node query.js'");

    } catch (err) {
        console.error("❌ CRITICAL ERROR:", err.message);
        if (err.message.includes("upsert")) {
            console.log("💡 Tip: Check if your Pinecone index dimensions are set to 3072.");
        }
    }
}

run();