/**
 * Governance Service — Approvals and audit trail
 * 
 * Manages the human-in-the-loop governance layer.
 * In production: backed by database + /integration/approvals/* endpoints.
 */

import type { ApprovalRequest } from '@/data/mock';
import type { ApprovalAction } from './contracts';
import { eventBus } from './event-bus';
import { approvals as mockApprovals } from '@/data/mock';

class GovernanceService {
  private approvals: Map<string, ApprovalRequest> = new Map();

  constructor() {
    mockApprovals.forEach(a => this.approvals.set(a.id, { ...a }));
  }

  /**
   * Request approval for a critical action.
   * In production: Called when OpenClaw or an agent requests a high-risk action.
   */
  requestApproval(request: Omit<ApprovalRequest, 'id' | 'status'>): ApprovalRequest {
    const approval: ApprovalRequest = {
      ...request,
      id: `ap-${Date.now()}`,
      status: 'pending',
    };

    this.approvals.set(approval.id, approval);

    eventBus.publish({
      id: `evt-${Date.now()}`,
      type: 'APPROVAL_REQUESTED',
      timestamp: new Date().toISOString(),
      source: 'GovernanceService',
      payload: { approvalId: approval.id, action: approval.action, risk: approval.risk },
    });

    return approval;
  }

  /**
   * Resolve (approve/reject) a pending approval.
   * In production: POST /integration/approvals/:id/resolve
   */
  resolve(action: ApprovalAction): ApprovalRequest | null {
    const approval = this.approvals.get(action.approval_id);
    if (!approval || approval.status !== 'pending') return null;

    approval.status = action.action === 'approve' ? 'approved' : 'rejected';

    eventBus.publish({
      id: `evt-${Date.now()}`,
      type: 'APPROVAL_RESOLVED',
      timestamp: new Date().toISOString(),
      source: 'GovernanceService',
      payload: {
        approvalId: approval.id,
        action: action.action,
        resolvedBy: action.resolved_by,
        originalAction: approval.action,
      },
    });

    return approval;
  }

  /**
   * List approvals.
   */
  listApprovals(filter?: { status?: string }): ApprovalRequest[] {
    let result = Array.from(this.approvals.values());
    if (filter?.status) result = result.filter(a => a.status === filter.status);
    return result;
  }

  getPendingCount(): number {
    return this.listApprovals({ status: 'pending' }).length;
  }
}

// Singleton instance
export const governanceService = new GovernanceService();
