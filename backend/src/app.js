import express from 'express';
import cors from 'cors';
import { authenticate, authorizeRoles } from './middleware/authRbac.js';
import { requestTelemetryMiddleware } from './observability/telemetry.js';
import authRouter from './routes/auth.js';
import employeesRouter from './routes/employees.js';
import attendanceRouter from './routes/attendance.js';
import leavesRouter from './routes/leaves.js';
import payrollRouter from './routes/payroll.js';
import policiesRouter from './routes/policies.js';
import workflowsRouter from './routes/workflows.js';
import analyticsRouter from './routes/analytics.js';
import observabilityRouter from './routes/observability.js';
import aiRouter from './routes/ai.js';
import { store } from './store/memoryStore.js';

const app = express();

const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:3000')
  .split(',')
  .map((o) => o.trim());

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('CORS_ORIGIN_NOT_ALLOWED'));
    },
    exposedHeaders: ['x-request-id'],
  })
);
app.use(express.json());
app.use(requestTelemetryMiddleware);

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'peoplecore-backend', requestId: req.requestId });
});

// Public auth endpoint
app.use('/api/v1/auth', authRouter);

// Protected HRMS endpoints
app.use('/api/v1', authenticate);
app.use('/api/v1/employees', employeesRouter);
app.use('/api/v1/attendance', attendanceRouter);
app.use('/api/v1/leaves', leavesRouter);
app.use('/api/v1/payroll', payrollRouter);
app.use('/api/v1/policies', policiesRouter);
app.use('/api/v1/workflows', workflowsRouter);
app.use('/api/v1/analytics', analyticsRouter);
app.use('/api/v1/observability', observabilityRouter);
app.use('/api/v1/ai', aiRouter);

app.get('/api/v1/audit-logs', authorizeRoles('HR_OFFICER', 'ADMIN'), (req, res) => {
  res.json({ data: store.auditLogs });
});

export default app;