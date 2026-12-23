export type Job = { id: string; run: () => Promise<void> };

export class JobQueue {
  private jobs: Job[] = [];

  enqueue(job: Job): void {
    this.jobs.push(job);
  }

  get size(): number {
    return this.jobs.length;
  }

  /** Runs all queued jobs in order and returns the number processed. */
  async drain(): Promise<number> {
    let done = 0;
    for (let job = this.jobs.shift(); job; job = this.jobs.shift()) {
      await job.run();
      done++;
    }
    return done;
  }
}
