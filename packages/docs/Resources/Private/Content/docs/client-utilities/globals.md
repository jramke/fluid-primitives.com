# Globals

**Reads the request-wide values your global context exposes to the client.**

Values that every component needs, or constants for your own entry files like icons, come from the [global context](/docs/core-concepts/context#content-global-context) on the server. Getters marked `#[ExposeToClient]` are written once into `window.FluidPrimitives.globals`, and `getGlobal()` reads them.

## Usage

```php
// GlobalContext.php
#[ExposeToClient(name: 'lightbox.icons')]
public function getLightboxIcons(): array
{
    return ['close' => '<svg>...</svg>'];
}
```

```typescript
import { getGlobal } from 'fluid-primitives';

const icons = getGlobal<Record<string, string>>('lightbox.icons', {});
const locale = getGlobal<string>('locale');
```

## getGlobal

```typescript
function getGlobal<T = unknown>(path: string): T | undefined;
function getGlobal<T>(path: string, fallback: T): T;
```

The path is a dot path. A key that literally contains a dot wins, otherwise the path walks objects and arrays segment by segment (`getGlobal('items.0.label')`). A missing segment gives `undefined`, or the fallback when you pass one.

`locale` and `debug` are always available. Everything else is whatever your global context exposes.

## getGlobals

```typescript
function getGlobals(): FluidPrimitivesGlobals | null;
```

Returns the whole `globals` object, or `null` when the page has no hydration data. That is the case on a page where no component hydrates and no template reads a global, see [Hydration](/docs/core-concepts/hydration#content-globals). In entry code that can run on such a page, recommended: read with `getGlobal()` and a fallback.

## Debug mode

The `debug` global is `true` in the Development application context. It turns on everything that helps you while you develop:

- The console warns you when a component looked different before it hydrated, with the part and the attribute. In most cases a template leaves out a state such as `hidden`.
- `window.htmlPrimitives` holds the hydration data and the running instances, to inspect them in the console.
- The library prints its own warnings, for example for a Pagination with a `fetchUrl` and no `loadPage`.

It works the same with the Vite dev server and with built assets. To turn it on for a staging site, override `getDebug()` in your [global context](/docs/core-concepts/context#content-global-context). Keep it off in production: `window.htmlPrimitives` shows the state of every component to any script on the page.

Put checks of your own behind the `debug` global in your entry files:

```typescript
import { getGlobal } from 'fluid-primitives';

const trigger = document.querySelector<HTMLElement>('[data-lightbox-trigger]');

if (getGlobal('debug') && trigger && !trigger.dataset.id) {
    console.warn('Missing data-id on the lightbox trigger', trigger);
}
```
