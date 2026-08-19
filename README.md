# @fixedlink/payload

Short links for [Payload](https://payloadcms.com), backed by
[FixedLink](https://fixed.link).

Publish a document and it gets a short link on your own domain. Change the
slug six months later and the short link still works, because the plugin moves
it with the document. That is the whole idea.

```bash
pnpm add @fixedlink/payload
```

## Setting it up

```ts
import { buildConfig } from 'payload'
import { fixedLinkPlugin } from '@fixedlink/payload'

export default buildConfig({
  plugins: [
    fixedLinkPlugin({
      apiKey: process.env.FIXEDLINK_API_KEY!,
      collections: [
        {
          collection: 'posts',
          url: ({ doc }) => `https://acme.com/blog/${doc.slug}`,
          tags: ['blog'],
        },
      ],
    }),
  ],
})
```

`url` is the only part you have to write. Payload has no idea what a document's
public address is, so you say, and returning `null` leaves that document out.

Get an API key from Dashboard, Settings, API. It is shown once. API access is a
paid feature.

## What an editor sees

A **Short link** panel in the sidebar. The link itself with a copy button,
clicks over the last week, month, quarter or year, and the QR code behind a
toggle. Below it, the domain to publish on and a checkbox for documents that
should not have a short link at all.

Nothing in that panel talks to FixedLink directly. The API key is a server
secret, and an admin bundle is a browser bundle, so the sidebar reads through
four endpoints this plugin mounts. Each one refuses anybody who is not signed
in to Payload.

## What it does on save

| When | What happens |
|---|---|
| First save | a link is created, pointing at `url(...)` |
| The URL changes | the link's destination follows it, the short URL does not change |
| Published | the link resolves |
| Back to draft | the link is paused |
| Deleted | the link is paused, kept, or deleted, your choice |

A save is never blocked. If FixedLink is unreachable the document still saves,
the failure is logged, and the sidebar offers a button that tries again. An
article should not be refused because a link shortener is having a bad day.

Nothing is written when neither the destination nor the status changed, so a
typo fix does not cost an API call.

## Options

| | | |
|---|---|---|
| `apiKey` | required | An API key. Keep it in an env var. |
| `collections` | required | Which collections get links, and where they point. |
| `baseUrl` | `https://fixed.link` | Only worth setting for a self-hosted instance. |
| `enabled` | `true` | Turn it off without uninstalling. The fields stay, so nothing is lost. |
| `fieldName` | `fixedlink` | Name of the group added to each synced collection. |
| `onDelete` | `pause` | `pause`, `delete` or `keep`. |
| `routePrefix` | `/fixedlink` | Where the admin endpoints are mounted. |

Per collection:

| | | |
|---|---|---|
| `collection` | required | The slug. |
| `url` | required | `({ collection, doc, req }) => string \| null`. |
| `tags` | | Applied to every link the collection creates. |
| `monitor` | | Watch the destination and email when it stops answering. |
| `domainId` | | Default custom domain. The editor can pick a different one. |

## Two things to know

**The domain is fixed once the link exists.** `PATCH /links/{id}` cannot move a
link between domains, so the picker goes read-only after the first save. Pick
the domain before you publish, or make a new link.

**Deleting a document pauses its link.** A short link outlives the page it was
made for. It is on a poster, in an email that was already sent, in somebody's
bookmarks. Pausing keeps it recoverable. Set `onDelete: 'delete'` if you would
rather it were gone.

## Contributing

```bash
pnpm install
pnpm test
pnpm typecheck
pnpm build
```

`main` and `exports` point at `dist`, so build before anything consumes the
package. `pnpm build` is fast and `pnpm test` does not need it.

Until `@fixedlink/api-client` is on npm, add an override to
`pnpm-workspace.yaml` pointing at a build of it:

```bash
cd ../fixedlink/packages/api-client && pnpm build && pnpm pack \
  --pack-destination ../../../fixedlink-payload/.pkg
cd ../../../fixedlink-payload
mkdir -p .pkg/api-client && tar -xzf .pkg/fixedlink-api-client-0.1.0.tgz \
  -C .pkg/api-client --strip-components=1
```

```yaml
overrides:
  '@fixedlink/api-client': link:./.pkg/api-client
```

Leave that out of any commit. CI installs from the registry.

There is a Payload app to try it in at `../fixedlink-payload-dev`, which is not
in any repo.

MIT.
