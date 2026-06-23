require('dotenv/config');
const { createClient } = require('@supabase/supabase-js');
const pdfParse = require('pdf-parse');
const bucket = process.env.S3_BUCKET;
const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const filePath = 'uploads/dev-org/3450ad30-f85d-4a23-a492-969cd16cd2bc.pdf';
(async () => {
  if (!bucket || !url || !key) {
    console.error('Missing Supabase env vars: ', { bucket, url, key });
    process.exit(1);
  }
  const supabase = createClient(url, key);
  const { data, error } = await supabase.storage.from(bucket).download(filePath);
  console.log('DOWNLOAD ERROR:', error);
  if (error || !data) return;
  const arrayBuffer = await data.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  console.log('BUFFER LENGTH:', buffer.length);
  const parsed = await new pdfParse.PDFParse({ data: buffer }).getText();
  console.log('PARSED TEXT LENGTH:', parsed?.text?.length || parsed.length);
  console.log('PREVIEW:', parsed?.text?.slice(0, 300) || parsed.slice(0, 300));
})();
