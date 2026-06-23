const { PrismaService } = require('./dist/src/core/prisma/prisma.service');
(async () => {
  const prisma = new PrismaService();
  try {
    const rows = await prisma.$queryRaw`SELECT column_name, column_default, is_nullable, data_type FROM information_schema.columns WHERE table_name='DocumentChunk' ORDER BY ordinal_position;`;
    console.log(JSON.stringify(rows, null, 2));
  } catch (err) {
    console.error(err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
})();
