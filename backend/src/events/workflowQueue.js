import { logAudit } from '../store/memoryStore.js';

export class AsyncWorkflowQueue {
  constructor({ maxRetries = 2 } = {}) {
    this.maxRetries = maxRetries;
    this.queue = [];
    this.processedKeys = new Set();
    this.completedJobs = [];
    this.dlq = [];
    this.handlers = new Map();
  }

  registerHandler(eventType, handlerFn) {
    this.handlers.set(eventType, handlerFn);
  }

  enqueue({ eventId, eventType, payload, idempotencyKey = eventId }) {
    if (this.processedKeys.has(idempotencyKey)) {
      return {
        enqueued: false,
        duplicate: true,
        idempotencyKey,
        message: 'Duplicate event ignored via idempotency key',
      };
    }

    const job = {
      eventId,
      eventType,
      payload,
      idempotencyKey,
      attempts: 0,
      status: 'QUEUED',
      createdAt: new Date().toISOString(),
    };

    this.processedKeys.add(idempotencyKey);
    this.queue.push(job);
    return { enqueued: true, duplicate: false, job };
  }

  async processNext() {
    const job = this.queue.shift();
    if (!job) return null;

    const handler = this.handlers.get(job.eventType);
    if (!handler) {
      job.status = 'FAILED_NO_HANDLER';
      this.dlq.push({ ...job, error: `No handler registered for ${job.eventType}` });
      return job;
    }

    while (job.attempts <= this.maxRetries) {
      try {
        job.attempts += 1;
        const output = await handler(job.payload, job);
        job.status = 'COMPLETED';
        job.output = output;
        job.completedAt = new Date().toISOString();
        this.completedJobs.push(job);
        logAudit('SYSTEM_WORKER', 'EVENT_PROCESSED', job.eventId, {
          eventType: job.eventType,
          attempts: job.attempts,
        });
        return job;
      } catch (err) {
        if (job.attempts > this.maxRetries) {
          job.status = 'DEAD_LETTER';
          job.lastError = err.message;
          this.dlq.push(job);
          logAudit('SYSTEM_WORKER', 'EVENT_MOVED_TO_DLQ', job.eventId, {
            eventType: job.eventType,
            error: err.message,
          });
          return job;
        }
      }
    }
    return job;
  }

  async drainAll() {
    const results = [];
    while (this.queue.length > 0) {
      const processed = await this.processNext();
      if (processed) results.push(processed);
    }
    return results;
  }

  replayDlqJob(eventId) {
    const idx = this.dlq.findIndex((j) => j.eventId === eventId);
    if (idx === -1) return null;
    const [job] = this.dlq.splice(idx, 1);
    job.attempts = 0;
    job.status = 'QUEUED';
    delete job.lastError;
    this.queue.push(job);
    return job;
  }
}

export const workflowQueue = new AsyncWorkflowQueue({ maxRetries: 2 });

// Default Workforce Event Consumers
workflowQueue.registerHandler('EMPLOYEE_ONBOARDED', async (payload) => {
  return {
    checklistCreated: true,
    employeeId: payload.employeeId,
    tasks: ['Provision Corporate Email', 'Assign Laptop & Badge', 'Schedule HR Orientation'],
  };
});

workflowQueue.registerHandler('LEAVE_DECIDED', async (payload) => {
  if (payload.simulateTransientFailure) {
    throw new Error('SMTP_GATEWAY_TIMEOUT');
  }
  return {
    notified: true,
    recipient: payload.employeeId,
    decision: payload.decision,
  };
});

workflowQueue.registerHandler('PAYROLL_FINALIZED', async (payload) => {
  return {
    payslipsDispatched: payload.employeeCount || 0,
    month: payload.month,
  };
});