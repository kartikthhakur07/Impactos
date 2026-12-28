import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { connectDB, getDatabaseStatus } from './db.js';

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
  const db = getDatabaseStatus();

  res.json({
    ok: true,
    service: 'impactos-server',
    database: db.state,
    databaseError: db.error,
    timestamp: new Date().toISOString(),
  });
});

await connectDB();

app.listen(PORT, () => {
  console.log(`[server] Running on http://localhost:${PORT}`);
});
