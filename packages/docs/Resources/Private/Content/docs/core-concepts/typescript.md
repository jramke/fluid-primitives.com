# TypeScript

**Types the `props` your client code gets from the server.**

The props of a primitive come with its class. For the props you add yourself, one command reads your templates and writes the types.

## Get the props of a primitive typed

Pass the class to [`mount` or `mountAll`](/docs/client-utilities/mounting). There is nothing to install or to generate:

```typescript
import { mount } from 'fluid-primitives';
import { Collapsible } from 'fluid-primitives/collapsible';

mount('ui:collapsible', 'shipping-details', Collapsible, ({ props }) =>
    new Collapsible({
        ...props,
        // props.defaultOpen is a boolean or undefined
        onOpenChange: ({ open }) => {
            localStorage.setItem('shipping-details-open', String(open));
        },
    }).init()
);
```

`props` holds what the constructor of `Collapsible` takes, without the functions, because the server cannot send one. TypeScript also reports a callback that forgets to return the instance.

## Generate the types of your own props

Run the command from your project root:

```bash
vendor/bin/typo3 ui:types
```

It writes `types.generated/fluid-primitives.d.ts`, or the file you pass with `--output`. Take a store map with these props:

```html
<ui:prop name="center" type="MyVendor\MyExtension\Domain\Dto\Coordinates" client="{true}" />
<ui:prop name="zoom" type="int" default="12" client="{true}" />
<ui:prop name="label" type="string" optional="{true}" client="{true}" />
<ui:prop name="stops" type="string[]" client="{true}" />
```

The file then knows what `mountAll('ui:storeMap', ({ props }) => ...)` gets:

```typescript
declare module 'fluid-primitives' {
    interface HydrationProps {
        'ui:storeMap': {
            center: {
                lat: number;
                lng: number;
            };
            zoom: number;
            label?: string;
            stops: string[];
        };
    }
}
```

It contains every root component of your collections that sends something to the client:

- every `ui:prop` with `client="{true}"`, see [Client props](/docs/core-concepts/arguments#content-client-props). Only a prop that can be missing is optional: `optional="{true}"` without a `default`.
- every getter of the context with `#[ExposeToClient]`, see [Exposing context to client](/docs/core-concepts/context#content-exposing-context-to-client). A getter replaces a prop of the same name, and `excludeIfNull: true` makes it optional.

A wrapper around a primitive is in the file too. Add a `searchUrl` to your `ui:combobox`, and `mountAll('ui:combobox', Combobox, ({ props }) => ...)` has it next to the props of the class.

Run the command again after you change a client prop or a getter.

### Add the file to your tsconfig

Include it with a glob. A plain `"types.generated"` entry reads as a file name because of the dot, and TypeScript skips the folder:

```json
{
    "include": ["src", "types.generated/*.d.ts"]
}
```

### Check the file in CI

Commit the file, so your frontend build reads the types without PHP. This fails a pipeline when somebody forgot to run the command:

```bash
vendor/bin/typo3 ui:types && git diff --exit-code types.generated
```

Prettier leaves the file alone. If your project formats without semicolons, add it to your `.prettierignore`, or Prettier removes the one after the import.

## Describe a prop precisely

| PHP type                                             | TypeScript type                          |
| ---------------------------------------------------- | ---------------------------------------- |
| `string`, `bool`                                     | `string`, `boolean`                      |
| `int`, `float`                                       | `number`                                 |
| `string[]`                                           | `string[]`                               |
| `string\|int`                                        | `number \| string`                       |
| an enum                                              | its values, `"horizontal" \| "vertical"` |
| a class                                              | what it is as JSON, see below            |
| a `ListCollection`                                   | `CollectionWire`, the plain data of it   |
| `array`, `object`, `mixed`, an interface, `DateTime` | `any`                                    |

A docblock says more than a native type, so `ui:types` prefers it on a getter, on `jsonSerialize()` and on a public property:

| In a docblock                         | TypeScript type                       |
| ------------------------------------- | ------------------------------------- |
| `list<string>`                        | `string[]`                            |
| `array<string, int>`                  | `Record<string, number>`              |
| `array{currency: string, rate?: int}` | `{ currency: string; rate?: number }` |
| `string\|null`                        | `string \| null`                      |

```php
use Jramke\FluidPrimitives\Attributes\ExposeToClient;

/**
 * @return array{currency: string, amount: float}|null
 */
#[ExposeToClient(excludeIfNull: true)]
public function getDiscount(): ?array
{
    // ...
}
```

This is `discount?: { currency: string; amount: number }` in the file.

### Use PHP objects

An object reaches the client as JSON, and its type follows that. A class with `JsonSerializable` has the type its `jsonSerialize()` returns, so describe it with `@return`:

```php
namespace MyVendor\MyExtension\Domain\Dto;

final readonly class Coordinates implements \JsonSerializable
{
    public function __construct(
        private float $latitude,
        private float $longitude,
    ) {}

    /**
     * @return array{lat: float, lng: float}
     */
    public function jsonSerialize(): array
    {
        return ['lat' => $this->latitude, 'lng' => $this->longitude];
    }
}
```

Any other class has the type of its public properties. Describe the items of a list with `@param list<OpeningHours> $hours` on the constructor.

## Write the types by hand

`ui:types` only fills the interface `HydrationProps`. In a small project you can do that yourself, in any `.ts` file:

```typescript
declare module 'fluid-primitives' {
    interface HydrationProps {
        'ui:storeMap': { zoom: number; label?: string };
    }
}
```

Leave out `id` and `ids`, every component has them. `HydrationPropsOf` gives you the props of a name or a class for a function of your own:

```typescript
import { mountAll, type HydrationPropsOf } from 'fluid-primitives';

function drawMap(canvas: HTMLElement, props: HydrationPropsOf<'ui:storeMap'>) {
    // ...
}

mountAll('ui:storeMap', ({ part, props }) => drawMap(part('canvas'), props));
```

## Type other PHP classes

`ui:types` writes the client props and what they contain. For another class, such as the JSON an Extbase action returns to [`extbase.get()`](/docs/client-utilities/extbase), use [spatie/typescript-transformer](https://github.com/spatie/typescript-transformer) in your project or write the type by hand.

## Common problems

### A type is `any`

PHP does not say what is in there. Use `type="string[]"` instead of `type="array"`, and add a `@return array{...}` to `jsonSerialize()` or to the getter. A class that contains itself is `any` at that point, and so is a class without public properties.

### `mountAll` gives untyped props

Check that `types.generated/*.d.ts` is part of your `include`, that the component has client props and that you ran the command after the last change.

### A union of texts is only `string`

`'small'|'large'` in a docblock becomes `string`. Use an enum for its values.

## API Reference

### `HydrationProps`

{% component: "ui:apiReference", arguments: { "symbol": "HydrationProps" } %}

### `HydrationPropsOf`

{% component: "ui:apiReference", arguments: { "symbol": "HydrationPropsOf" } %}
