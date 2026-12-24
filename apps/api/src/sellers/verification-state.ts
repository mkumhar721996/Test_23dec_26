export type VerificationStatus =
  | 'not_submitted'
  | 'checking'
  | 'verified'
  | 'pending_staff_review'
  | 'rejected'
  | 'action_needed';

export type VerificationMethod = 'automatic' | 'staff';

export type VerificationEvent =
  | { type: 'submit' }
  | { type: 'checkPassed' }
  | { type: 'checkFailed' }
  | { type: 'documentUnreadable' }
  | { type: 'staffApprove' }
  | { type: 'staffReject'; reason: string }
  | { type: 'resubmit' };

export type TransitionResult = {
  status: VerificationStatus;
  method?: VerificationMethod;
  reason?: string;
};

export class InvalidTransitionError extends Error {
  constructor(from: VerificationStatus, event: string) {
    super(`Cannot ${event} while verification is ${from}.`);
    this.name = 'InvalidTransitionError';
  }
}

export function transition(from: VerificationStatus, event: VerificationEvent): TransitionResult {
  const invalid = () => new InvalidTransitionError(from, event.type);
  switch (event.type) {
    case 'submit':
      if (from !== 'not_submitted') throw invalid();
      return { status: 'checking' };
    case 'resubmit':
      if (from !== 'rejected' && from !== 'action_needed') throw invalid();
      return { status: 'checking' };
    case 'checkPassed':
      if (from !== 'checking') throw invalid();
      return { status: 'verified', method: 'automatic' };
    case 'checkFailed':
      if (from !== 'checking') throw invalid();
      return { status: 'pending_staff_review' };
    case 'documentUnreadable':
      if (from !== 'checking') throw invalid();
      return { status: 'action_needed' };
    case 'staffApprove':
      if (from !== 'pending_staff_review') throw invalid();
      return { status: 'verified', method: 'staff' };
    case 'staffReject':
      if (from !== 'pending_staff_review' || !event.reason.trim()) throw invalid();
      return { status: 'rejected', reason: event.reason };
  }
}
