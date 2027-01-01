# Context

Context is how the parts of a component share data. Every part reads it as `{context}`. Native Fluid components have no counterpart.

## What's in context

A part finds these in `{context}`:

- `rootId` - the unique identifier of the component instance
- every prop of the root component
- `globals` - request-wide data shared by every component, see [Global Context](#content-global-context)

```html
<!-- ProductCard/Price.html -->
<p class="price">{context.currency} {context.price}</p>
```

## Exposing props to context

A part shares one of its own props with the parts nested in it when you mark the prop with `context="{true}"`:

```html
<!-- ProductCard/Variant.html -->
<ui:prop name="sku" type="string" context="{true}" />
```

The prop is then available as `{context.variant.sku}` in every part inside the variant. The key is the part's name.

## Accessing other components' context

To read the context of an enclosing component of another type, use `ui:context`. It takes the component with its namespace, as you write its tag, and assigns the context to a variable:

```html
<ui:productCard.root price="19.90" currency="EUR">
    <ui:dialog.root>
        <!-- Inside the dialog, read the product card's context -->
        <ui:context name="ui:productCard" as="cardContext" />
        <p>{cardContext.price} {cardContext.currency}</p>
    </ui:dialog.root>
</ui:productCard.root>
```

## Providers

A trigger in the header that opens a dialog from a content element further down sits outside its root. Give that root a provider: `<name>.provider` takes the props of the root and an `id`, and renders nothing. The root and the triggers link to it with `provider`, wherever they are on the page:

```html
<!-- Layouts/Default.html -->
<ui:dialog.provider id="cookie-settings" closeOnEscape="{false}" />

<!-- Partials/Footer.html -->
<ui:dialog.trigger provider="cookie-settings">Cookie settings</ui:dialog.trigger>

<!-- the content element -->
<ui:dialog.root provider="cookie-settings">
    <ui:dialog.content>...</ui:dialog.content>
</ui:dialog.root>
```

- The provider comes first. A part or `ui:context` that names a provider before it renders throws.
- The props go on the provider, and its `id` is the `rootId` of the root. The root keeps `class`, `asChild` and plain attributes. A prop or `rootId` on the root throws, except a prop set to its default value: Fluid can't tell it apart from an unset one, so the value of the provider wins.
- One provider and one root per `id`.
- A root whose folder holds parts has a provider, `ui:button.provider` included.
- The triggers of Dialog, Popover, Tooltip and Menu take `provider`, the Menu's context trigger too. Add `<ui:detachable />` to a part of your own to give it `provider`. A wrapper built with `ui:useProps` adds its own `<ui:detachable />`.
- Inside a Field, the root takes the Field's values onto the provided context. A part rendered before the root reads that context without them.

`ui:context` reads a provided context from anywhere after the provider, outside a component too:

```html
<ui:context name="ui:dialog" provider="cookie-settings" as="cookieDialogContext" />
```

See the detached triggers of [Dialog](/docs/components/dialog#content-detached-triggers), [Popover](/docs/components/popover#content-detached-triggers), [Tooltip](/docs/components/tooltip#content-detached-triggers) and [Menu](/docs/components/menu#content-detached-triggers).

## Custom context classes

For custom logic, create a PHP context class. It keeps templates clean and the logic testable.

### Setup

1. Create a class extending `AbstractComponentContext`
2. Name and namespace it after the component's template folder (see below)
3. Register the base namespace in your component collection

```php
public function getContextNamespaces(): array
{
    return [
        'MyVendor\\MyExtension\\Components\\Contexts',
    ];
}
```

The class name is the component's name plus `Context`. The folders above the component become sub-namespaces of the registered namespace:

| Template                        | Context class                |
| ------------------------------- | ---------------------------- |
| `ProductCard/Root.html`         | `ProductCardContext`         |
| `Catalog/ProductCard/Root.html` | `Catalog\ProductCardContext` |

### Example

```php
namespace MyVendor\MyExtension\Components\Contexts;

use Jramke\FluidPrimitives\Contexts\AbstractComponentContext;

class ProductCardContext extends AbstractComponentContext
{
    public function getDiscountPercent(): ?int
    {
        $price = (float)$this->get('price');
        $discountPrice = $this->get('discountPrice');

        if ($discountPrice === null || $price <= 0) {
            return null;
        }

        return (int)round((1 - (float)$discountPrice / $price) * 100);
    }

    public function getStockState(array $variant): object
    {
        $stock = (int)($variant['stock'] ?? 0);

        return (object)[
            'inStock' => $stock > 0,
            'lowStock' => $stock > 0 && $stock <= 5,
        ];
    }
}
```

A getter without arguments reads like a variable. A method with arguments goes through `ui:call`:

```html
<f:if condition="{context.discountPercent}">
    <span class="badge">-{context.discountPercent}%</span>
</f:if>

<f:variable
    name="stock"
    value="{context -> ui:call(method: 'getStockState', arguments: {0: variant})}"
/>
```

### Available methods in context classes

```php
$this->get('propName');              // Get a context value
$this->getAllVariables();            // Get all context variables
$this->getRenderingContext();        // Current Fluid rendering context
$this->getParentRenderingContext();  // Parent component's rendering context
$this->getRequest();                 // Current HTTP request
```

## Exposing context to client

Mark a getter with `#[ExposeToClient]` to send its value to the client as a prop. A method must be public and take no required parameters, otherwise it is skipped:

```php
use Jramke\FluidPrimitives\Attributes\ExposeToClient;

class ProductCardContext extends AbstractComponentContext
{
    // Arrives in the client props as `discountPercent`
    #[ExposeToClient(excludeIfNull: true)]
    public function getDiscountPercent(): ?int
    {
        // ...
    }

    // Arrives as `currency`
    #[ExposeToClient(name: 'currency')]
    public function getCurrencyCode(): string
    {
        return 'EUR';
    }
}
```

## Lifecycle methods

Run code before or after a root component renders:

```php
class LightboxContext extends AbstractComponentContext
{
    public function beforeRendering(): void
    {
        // Setup, modify parent context, etc.
    }

    public function afterRendering(string &$html): void
    {
        // Post-process HTML, cleanup, etc.
    }
}
```

{% component: "ui:alert", arguments: {"title": "Cleanup Required", "text": "If `beforeRendering()` changes the parent rendering context, restore it in `afterRendering()` to keep the change local to this component.", "variant": "warning"} %}

## Dependency injection

Inject TYPO3 services into a context through its constructor. The library registers every context as a service of its own, so autowiring and autoconfiguration in your `Services.yaml` (the TYPO3 default) are all it needs:

```php
class ProductCardContext extends AbstractComponentContext
{
    public function __construct(
        private readonly PriceFormatter $priceFormatter,
    ) {}

    public function getFormattedPrice(): string
    {
        return $this->priceFormatter->format((float)$this->get('price'));
    }
}
```

Every root gets its own instance of its context, also a root inside another root of the same component. A value you compute once and keep in a field of the context belongs to that root alone.

## Global context

Data that every component needs - design tokens, the page locale, icons - lives in the **global context**: one object per request that every component can read, the primitives of the library included. Native Fluid offers [`getAdditionalVariables()`](#content-additional-variables) on the component collection for this, which only serves the components of that collection and has no client side. The global context is the Fluid Primitives way. Read it as `{context.globals.<key>}` in a template and as `$this->getGlobals()` in a context class.

The library ships a default global context with two getters:

- `locale` - the language of the current site as a BCP 47 tag like `de-DE`, `null` when the render has no request, for example in a test
- `debug` - `true` in the Development application context, turns on the client's [debug mode](/docs/client-utilities/globals#content-debug-mode)

`getLocale()` is `final`, so your own global context adds getters and can override `getDebug()`, for example to turn debug mode on for a staging site. An override needs its own `#[ExposeToClient]`.

To add data, extend the library class and register it with `#[AsAlias]`:

```php
namespace MyVendor\MyExtension\Components\Contexts;

use Jramke\FluidPrimitives\Attributes\ExposeToClient;
use Jramke\FluidPrimitives\Contexts\GlobalContext as LibraryGlobalContext;
use Jramke\FluidPrimitives\Contexts\GlobalContextInterface;
use Symfony\Component\DependencyInjection\Attribute\AsAlias;
use TYPO3\CMS\Core\Utility\GeneralUtility;

#[AsAlias(GlobalContextInterface::class, public: true)]
final class GlobalContext extends LibraryGlobalContext
{
    // Read in templates and PHP: {context.globals.designTokens.colors.primary}
    public function getDesignTokens(): array
    {
        return ['colors' => ['primary' => '#0a7cff']];
    }
}
```

Like a component context, it is made of getters: `getDesignTokens()` is the key `designTokens`. A getter runs once per request, and the class can inject services through its constructor.

The sitepackage must [require `jramke/fluid-primitives`](/docs/getting-started#content-installation), otherwise your class could load before the library's and loses.

### Reading globals

```html
<time datetime="{date}" lang="{context.globals.locale}">...</time>

<div style="--accent: {context.globals.designTokens.colors.primary}">...</div>
```

In PHP, `get()` takes the same dot path. The first segment is a getter, the rest walks the returned array:

```php
$this->getGlobals()->get('locale');
$this->getGlobals()->get('designTokens.colors.primary');
```

Globals live under `context.globals`, separate from the data of the component, so a search for `context.globals` lists every use. The name `globals` is reserved: `getGlobals()` is `final` and a `<ui:prop name="globals">` is rejected.

### Exposing globals to the client

A getter marked `#[ExposeToClient]` on the global context is written once per page into its hydration data. The `name` can be a dot path, `myData.someValue` builds a nested object, and `excludeIfNull` works as on a component context. Read the values with [`getGlobal()`](/docs/client-utilities/globals), see also [Hydration](/docs/core-concepts/hydration#content-globals).

The library exposes `locale` and `debug` already.

{% component: "ui:alert", arguments: {"title": "Keep globals static", "text": "Globals end up in the cached page. Keep them the same for every visitor and small.", "variant": "warning"} %}

### Where does my data go?

| Need                                                           | Use                                                                                            |
| -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Variable in every component view, selected by component name   | `getAdditionalVariables()` on your component collection, see below                             |
| Project-wide data in every component, optionally on the client | a getter on your global context, `{context.globals.x}`, and `#[ExposeToClient]` for the client |
| Data of one component family with logic or services            | a getter on its `<Name>Context`, `{context.x}` inside that root                                |
| Per-instance client data                                       | `#[ExposeToClient]` on a component context getter, or `ui:prop client`                         |
| Constants for custom entry files                               | a global getter with `#[ExposeToClient(name: 'abc')]` and `getGlobal('abc')`                   |

### Additional variables

`getAdditionalVariables()` is the native Fluid hook to make a variable available in the views of components without a context class. Override it on your component collection. It receives the name of the component, so it can return different variables per component:

```php
public function getAdditionalVariables(string $viewHelperName): array
{
    return str_starts_with($viewHelperName, 'productCard') ? ['currency' => 'EUR'] : [];
}
```

```html
<span class="price">{price} {currency}</span>
```
