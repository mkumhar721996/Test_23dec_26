import { describe, expect, it } from 'vitest';
import { InvalidTransitionError, transition } from './verification-state';

describe('verification state machine', () => {
  it('submit moves not_submitted to checking', () => {
    expect(transition('not_submitted', { type: 'submit' })).toEqual({ status: 'checking' });
  });

  it('a passing check verifies automatically (AC2)', () => {
    expect(transition('checking', { type: 'checkPassed' })).toEqual({
      status: 'verified',
      method: 'automatic',
    });
  });

  it('a failed check waits for staff (AC3)', () => {
    expect(transition('checking', { type: 'checkFailed' })).toEqual({
      status: 'pending_staff_review',
    });
  });

  it('an unreadable document needs action (AC12)', () => {
    expect(transition('checking', { type: 'documentUnreadable' })).toEqual({
      status: 'action_needed',
    });
  });

  it('staff approval verifies with method staff (AC4)', () => {
    expect(transition('pending_staff_review', { type: 'staffApprove' })).toEqual({
      status: 'verified',
      method: 'staff',
    });
  });

  it('staff rejection keeps the reason (AC5)', () => {
    expect(
      transition('pending_staff_review', { type: 'staffReject', reason: 'Statement too old' }),
    ).toEqual({ status: 'rejected', reason: 'Statement too old' });
  });

  it('rejection needs a non-empty reason', () => {
    expect(() =>
      transition('pending_staff_review', { type: 'staffReject', reason: '  ' }),
    ).toThrow(InvalidTransitionError);
  });

  it('resubmit is allowed from rejected and action_needed (AC6)', () => {
    expect(transition('rejected', { type: 'resubmit' })).toEqual({ status: 'checking' });
    expect(transition('action_needed', { type: 'resubmit' })).toEqual({ status: 'checking' });
  });

  it('refuses every other transition', () => {
    expect(() => transition('verified', { type: 'resubmit' })).toThrow(InvalidTransitionError);
    expect(() => transition('verified', { type: 'staffApprove' })).toThrow(InvalidTransitionError);
    expect(() => transition('checking', { type: 'staffApprove' })).toThrow(InvalidTransitionError);
    expect(() => transition('rejected', { type: 'checkPassed' })).toThrow(InvalidTransitionError);
    expect(() => transition('pending_staff_review', { type: 'submit' })).toThrow(
      InvalidTransitionError,
    );
  });
});
