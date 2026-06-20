import { Router } from 'express';
import { explainCode } from '../controllers/explain.controller';
import { validate } from '../middleware/validate.middleware';
import { z } from 'zod';

const router = Router();

const ExplainRequestSchema = z.object({
  body: z.object({
    code: z.string().min(1, 'Code snippet cannot be empty').max(10000, 'Code too long'),
    language: z.enum(['javascript', 'typescript', 'python', 'java', 'cpp'], {
      errorMap: () => ({ message: 'Unsupported programming language' })
    })
  })
});

router.post('/explain', validate(ExplainRequestSchema), explainCode);

export default router;
