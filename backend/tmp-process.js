require('dotenv/config');
const { PrismaService } = require('./dist/src/core/prisma/prisma.service');
const { IngestionService } = require('./dist/src/modules/documents/ingestion/ingestion.service');
(async () => {
  const prisma = new PrismaService();
  try {
    const ingestion = new IngestionService(prisma);
    await ingestion.processDocument('d5234ae0-5f73-4163-96d5-f6af1c40f92e', 'uploads/dev-org/3450ad30-f85d-4a23-a492-969cd16cd2bc.pdf');
    const doc = await prisma.document.findUnique({ where: { id: 'd5234ae0-5f73-4163-96d5-f6af1c40f92e' }, include: { chunks: true } });
    console.log('DOC AFTER:', JSON.stringify(doc, null, 2));
  } catch (err) {
    console.error('ERROR RUNNING INGESTION:', err);
  } finally {
    await prisma.$disconnect();
  }
})();
