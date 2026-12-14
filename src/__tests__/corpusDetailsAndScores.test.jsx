import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import PlaygroundPage from '../pages/PlaygroundPage';
import KnowledgeBasePage from '../pages/KnowledgeBasePage';
import * as api from '../services/api';

describe('Normalized Retrieval Scores & Document Details Drawer', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('AC1: PlaygroundPage displays percentage relevance and 0-1 normalized score', async () => {
    vi.spyOn(api, 'searchKnowledgeBase').mockResolvedValue({
      mode: 'hybrid',
      timing_ms: 42,
      total_hits: 1,
      hits: [
        {
          chunk_id: 'c1',
          doc_id: 'd1',
          source: 'data/archive/e2e_rag_architecture.txt',
          content: 'Acme Inference uses BAAI/bge-reranker-v2-m3.',
          score: 0.874,
          vector_score: 0.8333,
          rerank_score: 0.874,
          labels: ['domain:rag'],
        },
      ],
    });

    render(
      <MemoryRouter>
        <PlaygroundPage />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /run search/i }));
    await waitFor(() => {
      expect(screen.getByText('87% match (0.874)')).toBeInTheDocument();
      expect(screen.getByText('retrieval: 0.833')).toBeInTheDocument();
    });
  });

  it('AC2: KnowledgeBasePage removes per-row Refresh and opens Document Details drawer', async () => {
    vi.spyOn(api, 'getDocuments').mockResolvedValue({
      items: [
        {
          id: 'doc-1',
          source: 'data/archive/e2e_rag_architecture.txt',
          source_type: 'text',
          status: 'COMPLETED',
          labels: ['domain:rag'],
          modified_at: '2026-12-14T10:00:00Z',
        },
      ],
      total: 1,
    });
    vi.spyOn(api, 'getDocumentDetails').mockResolvedValue({
      document: {
        id: 'doc-1',
        source: 'data/archive/e2e_rag_architecture.txt',
        source_type: 'text',
        status: 'COMPLETED',
        checksum: 'abc123',
        owner: 'platform-ai',
        sensitivity: 'internal',
        tier: 1,
        labels: ['domain:rag'],
      },
      embedding: {
        collection_name: 'rag_docs_bge_m3',
        embedding_model: 'BAAI/bge-m3',
        hybrid_enabled: true,
        vector_schema: 'dense (1024, Cosine) + sparse',
        chunk_count: 2,
      },
      recent_events: [],
    });

    render(
      <MemoryRouter>
        <KnowledgeBasePage user={{ id: 'admin', role: 'admin' }} />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('data/archive/e2e_rag_architecture.txt')).toBeInTheDocument();
    });

    expect(screen.queryByLabelText(/refresh data\/archive/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByLabelText('Document details for data/archive/e2e_rag_architecture.txt'));
    await waitFor(() => {
      expect(screen.getByText('Document Details')).toBeInTheDocument();
      expect(screen.getByText('2 chunks')).toBeInTheDocument();
      expect(screen.getByText('rag_docs_bge_m3')).toBeInTheDocument();
    });
  });
});
