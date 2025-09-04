import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import { authRouter } from './routes/auth';
import { healthRouter } from './routes/health';
import { jobsRouter } from './routes/jobs';
import { applicationsRouter } from './routes/applications';
import { filesRouter } from './routes/files';
import { messagesRouter } from './routes/messages';

const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use(morgan('dev'));

app.use('/api/health', healthRouter);
app.use('/api/auth', authRouter);
app.use('/api/jobs', jobsRouter);
app.use('/api/applications', applicationsRouter);
app.use('/api/files', filesRouter);
app.use('/api/messages', messagesRouter);

app.get('/', (_req, res) => {
  res.json({ name: 'UHireME API', version: '0.1.0' });
});

app.use('/uploads', express.static('uploads'));

app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  res.status(500).json({ error: 'Internal Server Error' });
});

export default app;

