import { describe, it, expect, beforeEach } from 'vitest';
import type { ApprovalAction } from '../../integration/contracts';
import type { ApprovalRequest } from '../../types';

// Inline governance service for isolated testing
function createGovernanceService() {
  const approvals = new Map<string, ApprovalRequest>();
  let nextId = 1;

  return {
    _approvals: approvals,

    requestApproval(request: Omit<ApprovalRequest, 'id' | 'status'>): ApprovalRequest {
      const approval: ApprovalRequest = {
        ...request,
        id: `ap-test-${nextId++}`,
        status: 'pending',
      };
      approvals.set(approval.id, approval);
      return approval;
    },

    resolve(action: ApprovalAction): ApprovalRequest | null {
      const approval = approvals.get(action.approval_id);
      if (!approval || approval.status !== 'pending') return null;
      approval.status = action.action === 'approve' ? 'approved' : 'rejected';
      return approval;
    },

    listApprovals(filter?: { status?: string }) {
      let result = Array.from(approvals.values());
      if (filter?.status) result = result.filter(a => a.status === filter.status);
      return result;
    },

    getPendingCount() {
      return this.listApprovals({ status: 'pending' }).length;
    },
  };
}

const sampleApproval: Omit<ApprovalRequest, 'id' | 'status'> = {
  action: 'Deploy to production',
  requestedBy: 'OpenClaw Orchestrator',
  agentId: 'a1',
  agentName: 'Deploy Bot',
  risk: 'critical',
  timestamp: new Date().toISOString(),
  details: 'Production deployment of v2.4.1',
};

describe('GovernanceService', () => {
  let gov: ReturnType<typeof createGovernanceService>;

  beforeEach(() => {
    gov = createGovernanceService();
  });

  it('should create a pending approval request', () => {
    const approval = gov.requestApproval(sampleApproval);

    expect(approval.status).toBe('pending');
    expect(approval.action).toBe('Deploy to production');
    expect(approval.risk).toBe('critical');
    expect(gov.listApprovals()).toHaveLength(1);
  });

  it('should approve a pending request', () => {
    const approval = gov.requestApproval(sampleApproval);

    const resolved = gov.resolve({
      approval_id: approval.id,
      action: 'approve',
      resolved_by: 'Admin',
    });

    expect(resolved?.status).toBe('approved');
    expect(gov.getPendingCount()).toBe(0);
  });

  it('should reject a pending request', () => {
    const approval = gov.requestApproval(sampleApproval);

    const resolved = gov.resolve({
      approval_id: approval.id,
      action: 'reject',
      resolved_by: 'Admin',
      reason: 'Too risky',
    });

    expect(resolved?.status).toBe('rejected');
    expect(gov.getPendingCount()).toBe(0);
  });

  it('should NOT resolve an already-resolved approval', () => {
    const approval = gov.requestApproval(sampleApproval);
    gov.resolve({ approval_id: approval.id, action: 'approve', resolved_by: 'Admin' });

    const secondAttempt = gov.resolve({ approval_id: approval.id, action: 'reject', resolved_by: 'Other' });
    expect(secondAttempt).toBeNull();
  });

  it('should return null for unknown approval ID', () => {
    const result = gov.resolve({ approval_id: 'nonexistent', action: 'approve', resolved_by: 'Admin' });
    expect(result).toBeNull();
  });

  it('should filter approvals by status', () => {
    gov.requestApproval(sampleApproval);
    const ap2 = gov.requestApproval({ ...sampleApproval, action: 'Scale instances' });
    gov.resolve({ approval_id: ap2.id, action: 'approve', resolved_by: 'Admin' });

    expect(gov.listApprovals({ status: 'pending' })).toHaveLength(1);
    expect(gov.listApprovals({ status: 'approved' })).toHaveLength(1);
    expect(gov.listApprovals()).toHaveLength(2);
  });

  it('should correctly count pending approvals', () => {
    gov.requestApproval(sampleApproval);
    gov.requestApproval({ ...sampleApproval, action: 'Action 2' });
    gov.requestApproval({ ...sampleApproval, action: 'Action 3' });

    expect(gov.getPendingCount()).toBe(3);

    const ap = gov.listApprovals()[0];
    gov.resolve({ approval_id: ap.id, action: 'reject', resolved_by: 'Admin' });

    expect(gov.getPendingCount()).toBe(2);
  });
});
