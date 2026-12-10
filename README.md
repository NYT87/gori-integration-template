# Gori integration template

A starting point for a [Gori](https://github.com/NYT87/gori) integration that lives outside Gori's repository. It holds one read
tool, `acme.get_thing`, written with [`@gorihq/integration-kit`](https://github.com/NYT87/gori/tree/main/packages/integration-kit)
for integration contract `1`, and its tests.

Read [writing an integration](https://github.com/NYT87/gori/blob/main/docs/integrations.md) first: it sets the rules (tool IDs,
error codes, what never reaches a client) and the trust model.

## Make it yours

1. Click **Use this template** on GitHub, or copy this repository.
2. In `package.json`, rename the package (`gori-integration-<provider>` is the convention) and keep the `gori-integration`
   keyword. `@gorihq/core` stays a peer dependency: the deployment that installs your integration supplies it.
3. In `src/index.js`, set the integration `id`, `name`, `kind` and `credentials`, and replace the Acme tool with your own. Tool IDs
   are `<integration id>.<action>`; error codes are snake_case strings.
4. Keep `src/` to Web APIs (`fetch`, `URL`, `crypto`, ...): the same code runs on Node and on Cloudflare Workers. The test fails if
   anything under `src/` imports a Node built-in.
5. Update `test/acme.test.js` to match.

```sh
npm install
npm test
```

The tests use `node:test` and never call the real provider: `fakeFetch` answers every request and records it in `fetch.calls`.
They cover success, invalid input, missing credentials, a provider error (whose body is never returned) and a network failure.
CI (`.github/workflows/ci.yml`) runs `npm test` on every push to `main` and every pull request.

## List it in a deployment

Install the package in the Gori deployment, then add it to that deployment's `gori.config.js`:

```js
// gori.config.js
import builtIn from '@gorihq/integrations';
import acme from 'gori-integration-acme';

export default {
  // private: nobody may call it yet, the operator key included. Switch to public once you have read it.
  integrations: [...builtIn, { integration: acme, access: 'private' }],
};
```

Node reads the file at startup; the Worker bundles it, so redeploy after a change. Gori checks every integration again at startup
and refuses to start on the first problem, including one written for a contract major it does not support.

Installing an integration means trusting its author: its code runs inside Gori and sees the tokens, inputs and results of the
calls it handles.

## License

Apache-2.0
