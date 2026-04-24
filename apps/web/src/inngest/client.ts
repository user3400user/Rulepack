import { Inngest, EventSchemas } from 'inngest';

export interface ReviewRequestedEvent {
  name: 'review.requested';
  data: {
    review_id: string;
    brand_id: string;
    source_type: 'github' | 'zip';
    source_ref: string;
  };
}

export interface ReviewCompletedEvent {
  name: 'review.completed';
  data: {
    review_id: string;
    brand_id: string;
    score: number;
    consent_content_use: boolean;
  };
}

export interface ReviewFailedEvent {
  name: 'review.failed';
  data: {
    review_id: string;
    brand_id: string;
    reason: string;
  };
}

export interface ContentExtractRequestedEvent {
  name: 'content.extract.requested';
  data: {
    review_id: string;
    brand_id: string;
  };
}

export interface ContentGenerateRequestedEvent {
  name: 'content.generate.requested';
  data: {
    seed_id: string;
    review_id: string;
    brand_id: string;
    format: string;
    anonymized_findings: Array<{
      finding_id: string;
      check_id: string;
      severity: string;
      title: string;
      safe_evidence_file: string | null;
      safe_snippet: string | null;
      fix_summary: string;
    }>;
    score: number;
    hook_candidates: string[];
    story_beats: Array<{ type: string; text: string; timing_seconds?: number }>;
  };
}

export interface ContentPublishRequestedEvent {
  name: 'content.publish.requested';
  data: {
    asset_id: string;
    brand_id: string;
    platform: string;
  };
}

export type RulepackEvents =
  | ReviewRequestedEvent
  | ReviewCompletedEvent
  | ReviewFailedEvent
  | ContentExtractRequestedEvent
  | ContentGenerateRequestedEvent
  | ContentPublishRequestedEvent;

export const inngest = new Inngest({
  id: 'rulepack',
  name: 'Rulepack',
  schemas: new EventSchemas().fromUnion<RulepackEvents>(),
  eventKey: process.env.INNGEST_EVENT_KEY,
});
