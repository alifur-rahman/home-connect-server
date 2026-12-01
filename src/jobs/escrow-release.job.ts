

import cron from "node-cron";
import { escrowService } from "../models/payment/escrow.service";


const CRON_SCHEDULE = "*/15 * * * *";

let isRunning = false;


async function processEscrowReleases(): Promise<void> {
  
  if (isRunning) {
    console.log("[ESCROW JOB] Previous job still running, skipping...");
    return;
  }

  isRunning = true;
  const startTime = Date.now();

  try {
    console.log("[ESCROW JOB] Starting escrow release check...");

    const results = await escrowService.processScheduledReleases();

    const duration = Date.now() - startTime;
    console.log(
      `[ESCROW JOB] Completed in ${duration}ms. ` +
        `Processed: ${results.processed}, Released: ${results.released}, Errors: ${results.errors.length}`,
    );

    if (results.errors.length > 0) {
      console.error("[ESCROW JOB] Errors:", results.errors);
    }
  } catch (error) {
    console.error("[ESCROW JOB] Fatal error:", error);
  } finally {
    isRunning = false;
  }
}


export function startEscrowReleaseJob(): cron.ScheduledTask {
  console.log(`[ESCROW JOB] Initializing with schedule: ${CRON_SCHEDULE}`);

  const task = cron.schedule(
    CRON_SCHEDULE,
    async () => {
      await processEscrowReleases();
    },
    {
      scheduled: true,
      timezone: "UTC",
    },
  );

  console.log("[ESCROW JOB] Cron job started successfully");

  
  processEscrowReleases().catch(console.error);

  return task;
}


export function stopEscrowReleaseJob(task: cron.ScheduledTask): void {
  task.stop();
  console.log("[ESCROW JOB] Cron job stopped");
}


export async function manuallyProcessEscrowReleases(): Promise<{
  processed: number;
  released: number;
  errors: string[];
}> {
  return processEscrowReleases().then(() =>
    escrowService.processScheduledReleases(),
  );
}
