import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import explainRoutes from './routes/explain.routes';
import { errorHandler } from './middleware/error.middleware';

const app = express();
const PORT = process.env.PORT || 5000;

app.use(helmet());
app.use(cors({ origin: '*' }));
app.use(express.json());

// Main API Router mount
app.use('/api', explainRoutes);

// Global Exception boundary handler
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
