import { defineIntegration } from '@gorihq/integration-kit';

const API = 'https://api.acme.test';

export default defineIntegration({
  id: 'acme',
  contract: 1, // the integration contract major this was written for
  kind: 'platform_key', // the operator enters one key for every workspace
  name: { en: 'Acme', ko: '애크미' },
  credentials: ['apiKey'],
  tools: [
    {
      id: 'acme.get_thing',
      access: 'read',
      title: 'Acme thing',
      summary: 'Read one thing by its id.',
      description: '물건 하나를 ID로 조회합니다.',
      input: {
        type: 'object',
        properties: { id: { type: 'string', minLength: 1 } },
        required: ['id'],
        additionalProperties: false,
      },
      output: {
        type: 'object',
        properties: { id: { type: 'string' }, name: { type: 'string' } },
      },
      // Returns the validated input, or null to reject it.
      parse: (input) =>
        typeof input?.id === 'string' && input.id ? { id: input.id } : null,
      async run({ input, secrets, fetch }) {
        // Core answers provider_not_configured before run when no key is saved; this covers an empty one.
        if (!secrets?.apiKey)
          return { status: 503, error: 'provider_not_configured' };
        let response;
        try {
          response = await fetch(
            `${API}/things/${encodeURIComponent(input.id)}`,
            { headers: { Authorization: `Bearer ${secrets.apiKey}` } },
          );
        } catch {
          return {
            status: 502,
            error: 'provider_unavailable',
            providerAttempts: 1,
          };
        }
        if (response.status === 404)
          return { status: 404, error: 'not_found', providerAttempts: 1 };
        // Never forward the provider's body: it can carry tokens or internal details.
        if (!response.ok)
          return { status: 502, error: 'provider_error', providerAttempts: 1 };
        const { id, name } = await response.json();
        return { status: 200, data: { id, name }, providerAttempts: 1 };
      },
    },
  ],
});
