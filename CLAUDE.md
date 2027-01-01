# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Fluid Primitives is a headless component library for TYPO3 Fluid templating. It provides UI primitives (Accordion, Dialog, Tabs, Select, etc.) that are server-rendered with PHP/Fluid and hydrated client-side with TypeScript using Zag.js state machines.

You can check out the docs `.md` files under `packages/docs/Resources/Private/Content/docs` or the index/nav under `packages/docs/Resources/Private/Content/nav.yaml` for more informations about core concepts of the library or some components.

A component page that is not stable yet carries `preview: true` in its YAML frontmatter (`---` block at the top of the `.md`), which shows a Preview tag next to its title and in the nav.

**Key technologies:**

- PHP 8.3 (TYPO3 extension, ViewHelpers, Contexts)
- TypeScript (client-side hydration using Zag.js)
- TYPO3 Fluid (HTML-like templating language)
- Tailwind CSS v4 (documentation site and registry styling)

## Design Principles

**Prefer a structural/naming fix over an internal flag.** Before adding another parameter, flag,
or special-case branch to make an edge case work, ask whether a small change to naming, folder
structure, or public API shape removes the need for it entirely - even at a small DX cost - as
long as the new shape keeps a similar level of DX while meaningfully simplifying long-term
maintenance. Default to the structural fix when it isn't clearly worse; if genuinely undecidable,
ask rather than defaulting to the flag. This applies now, pre-v1 (breaking changes are cheap), and
still applies post-v1 - a breaking structural fix can still be the right call later if it holds DX
steady while cutting maintenance cost; being past v1 doesn't by itself make accumulating internal
flags the correct default.

Example: a folder-shape-detected independent root example (`CheckboxGroup/Examples/SelectAll.fluid.html`)
shared a hydration/context bucket with the real `CheckboxGroup` component, because base-name
derivation only looks at the first dotted segment. The fix wasn't a new parameter on
`getComponentBaseNameFromViewHelperName()` to special-case it - it was not letting a component's
own folder also be the parent of an unrelated nested example in the first place (move examples out
of the component's own folder, e.g. `ui:checkboxGroupExamples.selectAll` or
`ui:examples.checkboxGroup.selectAll`, not `ui:checkboxGroup.examples.selectAll`).

**Think like a library, not like the case in front of you.** When you build a mechanism for the cases
that exist today, ask before you finish what else it could serve, in this repo and in a user's project:
other value types, other components and props, other lifecycle points, other shapes of the same input.
Then either build the general form or say in the answer what the mechanism does not cover and why, so
the gap is a decision and not an oversight. A user can implement the library's interfaces, extend any
context and write their own component collection, so treat those as public API: name them for what they
do, keep them small, document them, and list them in the changelog.

Example: a mechanism that turns an array prop into a value object was first built for arrays only. The
scalar shorthand (`positioning="top-end"`) came only when the user asked, though a string is as natural an
input there. Ask that question up front: which shapes can this input have, and which of them belong here?

## Project Structure

```txt
packages/
├── fluid-primitives/          # Main library (NPM + Composer package)
│   ├── Classes/               # PHP: ViewHelpers, Contexts, Services
│   ├── Resources/Private/
│   │   ├── Client/src/lib/    # Core TS: Component, Machine, etc.
│   │   └── Primitives/        # Component implementations
│   │       └── [Name]/        # e.g., Accordion/, Dialog/
│   │           ├── *.ts       # Component class
│   │           ├── *.entry.ts # Client-Side component entry files
│   │           └── *.html     # Fluid templates
└── docs/                      # Documentation website (TYPO3 sitepackage)
```

## Build/Development Commands

**Important:** Always use `ddev` prefix for `composer` and `npm` commands in this project.

```bash
# Individual commands
ddev npm run primitives:build # Build the fluid-primitives package
ddev npm run primitives:dev   # Watch mode for primitives
ddev npm run primitives:test  # Client unit tests (vitest + jsdom)
ddev npm run docs:build       # Build documentation site
ddev npm run docs:dev         # Dev server for docs (port 5173)
ddev npm run docs:generate    # Regenerate the API docs data (client utilities, self-made machines)
ddev npm run docs:generate:check  # Fail if the generated API docs data is outdated or a JSDoc is missing

# Code quality
ddev npm run format           # Format files with Prettier (takes file paths after `--`, default: everything)
ddev npm run format:check     # Check formatting without writing
ddev npm run types            # TypeScript type checking (tsc --noEmit)
ddev exec "cd packages/fluid-primitives && npm run types"  # The library's own tsc, including tests/Client (CI runs it too)
ddev composer format          # Format PHP files with Mago (takes file paths after `--`)
ddev composer lint            # Apply Rector and Mago fixes (--unsafe: review the diff), then format
ddev composer lint:check      # Check only, as CI does: Rector dry-run, Mago lint + analyze, format check
ddev composer mago:analyze    # Mago analyzer with its fixes applied (mago:analyze:check = report only)
```

A `PostToolUse` hook (`.claude/hooks/format.sh`) formats every file written or edited through Claude (PHP with Mago, the rest with Prettier).
The Prettier config (`.prettierrc`) lives there too, the root `.prettierrc.mjs` reads it. The Mago/Rector rules live in `packages/fluid-primitives/` (`mago.toml`, `rector.php`) so its CI runs standalone; the root `mago.toml` (`extends`) and `rector.php` only add the monorepo paths and excludes.
Mago is pinned exactly in the package (and locked in the root) on purpose: newer versions change what `--unsafe` rewrites. Rector is pinned the same way, with the PHPStan it runs on: the package has no lock file, so its CI would fail on the rules of a new release. Bump the package and the root together.

## Testing

Tests are located in `packages/fluid-primitives/tests/`. PHP code uses PHPUnit with the TYPO3 testing framework, client TypeScript uses vitest with jsdom (`tests/Client/`, run with `ddev npm run primitives:test`).

### Test Structure

```txt
packages/fluid-primitives/tests/
├── Unit/                      # Core infrastructure tests (utilities, registry, base classes)
├── Functional/                # Full TYPO3 tests with database (SQLite)
│   ├── ViewHelpers/           # ViewHelper rendering tests
│   └── Components/            # Component rendering tests (all primitives go here)
├── Client/                    # vitest + jsdom tests of the client: utilities, machines, and how components hydrate together
├── Fixtures/                  # Component collections/templates for tests, and files both test suites read (*.json)
├── Helper/                    # Test doubles and HtmlElement (the tag-scoped assertions of rendering tests)
├── Bootstrap.php              # Test bootstrap (autoloader + TYPO3 testing framework)
├── TestCase.php               # Base class for unit tests
└── ViewHelperTestCase.php     # Base class for ViewHelper tests
```

**Where to put tests:**

- **Functional/Components/** - All component tests (Accordion, Checkbox, Dialog, etc.). These test the full integration: context logic → Fluid template → HTML output. This ensures the context is correct AND the template uses it correctly.
- **Unit/** - Core infrastructure only (ComponentUtility, HydrationRegistry, TagAttributes, AbstractComponentContext). These are utilities/base classes not tied to specific components.
- **Client/** - TypeScript logic that runs in jsdom: pure helpers, machine guards/computed values, DOM helpers, and what Fluid adds to a html-primitives component (its templates, the Extbase submit, a control PHP rendered in a Field). What html-primitives does is tested there. Mirror the source path (`Client/Select/select.component.test.ts` for `Primitives/Select/Select.ts`). Behaviour that needs real focus, layout or paint (positioning, scrolling, popups) is verified in the docs site instead.
- **Fixtures/\*.json** - contracts PHP and TypeScript both implement: `part-naming.json` (`data-<component>-<part>` attributes, scope keys; `Unit/ComponentRefUtilityTest` + `Client/hydration.test.ts`) and `list-collection.json` (the wire shape of a `ListCollection` and what it means; `Unit/ListCollectionTest` + `Client/list-collection.test.ts`). Both sides read the same vectors, so neither can drift. Add a vector there, not a second copy of the expectation.
- **Fixtures/contract-cases.json** - what Zag renders on the server for every component, copied from `dist/contract-cases.json` of html-primitives. `Functional/Components/ZagFirstStateTest` compares the templates with it. Copy it again when you update html-primitives. A difference you keep goes into `KNOWN` of that test. Then run `npm run first-state` in the package too: it copies the rules `ui:part` reads into `Resources/Private/Contract/first-state.json`. The templates of the primitives write no state a rule covers (`hidden`, `data-state`, `aria-expanded`, `disabled`), `ui:part` does. A rule reads a prop as a template does, so a context computes one with a `getX()`, and the arguments of an item from `item` and `data` of `ui:part`. An attribute without a rule stays in the template.

### Running Tests

```bash
# From monorepo root (recommended for development; runs the fluid-primitives, benchmarks and docs suites)
ddev composer test

# From a standalone checkout of the package (used by GitHub Actions; needs its own `composer update`)
cd packages/fluid-primitives
composer test                   # Run all tests
composer test:unit              # Run unit tests
composer test:functional        # Run functional tests
composer lint:check             # Rector, Mago and format check, as the Lint workflow runs them
npm run format:check            # Prettier check, as the Lint workflow runs it

# Client TypeScript tests
ddev npm run primitives:test    # Run vitest once

# Without ddev, as the library's own CI does (.github/workflows/tests.yml: PHP matrix + a Node job)
cd packages/fluid-primitives
npm ci && npm test
```

### Test Quality Guidelines

Write meaningful tests that justify their existence. Avoid trivial tests.

**DO NOT write tests for:**

- Empty/null inputs returning empty/null outputs (e.g., `expect(new Foo())->toBeEmpty()`)
- Simple getter/setter behavior
- Single-line wrapper functions around standard library calls
- Obvious type coercions (e.g., `'Accordion'` → `'accordion'`)
- Edge cases that test the same code path as existing tests

**DO write tests for:**

- Complex business logic with multiple code paths
- Integration points (e.g., HydrationRegistry + AssetCollector)
- Error conditions and exception handling
- State management logic (e.g., expanded/disabled states)
- Security-relevant behavior (e.g., HTML escaping)

**Consolidate related tests** into single test cases when they verify the same behavior:

```php
// BAD: Multiple trivial tests
#[Test]
public function returnsFalseWhenValueNotInArray(): void
#[Test]
public function returnsTrueWhenValueInArray(): void
#[Test]
public function handlesMultipleValues(): void

// GOOD: Single consolidated test
#[Test]
public function returnsExpandedBasedOnDefaultValueArrayMembership(): void
it('returns expanded based on defaultValue array membership', function () {
    $this->assertTrue($context->getItemState(['value' => 'item-1'])->expanded);
    $this->assertFalse($context->getItemState(['value' => 'item-3'])->expanded);
});
```

**Assert on one element, not on the page.** Rendering tests use `elementWith()`, `elementsWith()`, `valuesOf()` and `elementsByValue()` of `Functional/FunctionalTestCase`, which return the attributes of one opening tag. A substring of the whole page is satisfied by the wrong element or a longer attribute name (`disabled` inside `data-disabled`, `name="x"` inside a Field root's `data-name="x"`, slot text echoed back from the template).

**A negative assertion needs a positive control** - the tag it is about must be proven to exist (`elementWith()` fails when it does not), or the test passes when the thing is simply missing. The same goes for a client test of "nothing happens": a stopped machine ignores events anyway, so assert on an effect the leaking listener would cause itself.

**A test must fail when what it guards is removed.** When in doubt, break the production code on purpose and watch it go red - several tests found in review passed for an unrelated reason.

**Test names should describe behavior, not implementation:**

```php
// BAD
#[Test]
public function itCallsStr_containsWithCorrectArguments(): void

// GOOD
#[Test]
public function skipsPrimitivesNamespacesWhenExtractingBaseName(): void
```

## Code style

- PHP: [mago](https://mago.carthage.software) (`mago.toml`) + [rector](https://github.com/rectorphp/rector)
  (`rector.php`) for TYPO3-version portability.
- TS/JS: Prettier (`.prettierrc`).
- Indentation: per `.editorconfig` (4 spaces, 2 for YAML).
- Comments: bare minimum — only for a non-obvious constraint or mechanism, never restating what the code does.
- Docs pages, examples and user-facing comments: follow `TONE_OF_VOICE.md`.

## JSDoc for the public surface

The API docs of the client utilities (`Client/src/lib`) and of html-primitives' own machines (Field, Form, Input, ...: the
`*.machine.ts` of `html-primitives`, whose package ships its sources) are generated from the TypeScript sources by
`packages/docs/scripts/generate-api-docs.mjs` into `Content/generated/` (committed). Rerun
`docs:generate` after touching a JSDoc or a public signature - `docs:generate:check` fails otherwise.

- **Everything in a JSDoc block lands in the docs.** Maintainer-only notes belong in `//` comments.
- Every export, public member, prop and API member needs a summary. Mark what is not public with `@internal`.
- Tags: `@param name - text`, `@returns`, `@default`, `@example`, `@deprecated`, `{@link X}` (rendered as inline
  code). Any other tag is an error, so put a `@scope/package` name in backticks.
- A `data-*` attribute rendered by a machine needs a JSDoc on its key in the `connect.ts`, unless it is one of the
  standard state attributes (`data-disabled`, `-invalid`, `-valid`, `-required`, `-readonly`, `-touched`, `-dirty`,
  `-filled`, `-focus`).
- Show it on a page with `{% component: "ui:apiReference", arguments: { "symbol": "ExportName" } %}`. The page author
  writes the heading. A self-made machine needs nothing on its page, `ui:componentPropsTable` picks up
  `generated/machines/<name>.json` before `generated/zag-docs/<name>.json`.
- A plain `<h2>` or `<h3>` in a component template appears in the table of contents: `ComponentHeadingsExtension` turns it
  into a real heading with an id and a permalink. Give a heading an attribute (a class) to keep it out.

## Commit messages

Conventional Commits, preferred and not enforced: `feat(select): ...`, `fix(core): ...`, `feat(ui:attributes)!: ...`
for a breaking change. The scope is the heading of the changelog entry (a component, `ui:<name>`,
`client`, `cli` or `core`). The scope table and the type-to-changelog mapping live in
`packages/fluid-primitives/CONTRIBUTING.md`, one source for the commit, the changelog entry and the `changelog` skill.

## Changelog

`packages/fluid-primitives/CHANGELOG.md` feeds the docs page `/docs/releases` (symlinked, not copied). Before
committing a change in `packages/fluid-primitives`, run the `changelog` skill: it decides whether the change needs
an entry under `## Unreleased` and writes it. Entries sit under a heading per scope, breaking ones under `### Breaking changes` (see
`CONTRIBUTING.md`).

## Pull requests

Before you open a PR in `packages/fluid-primitives` or `packages/fluid-types`, or when asked to review one of
their branches, run the `pr-review` agent (Agent tool, `subagent_type: "pr-review"`) and give it the package
dir. It reviews with a fresh context: bugs, security, the rules in this file, and the design and DX of the
change. Fix what is real, then open the PR. List the findings and suggestions you did not take, with the
reason, under "Review notes" in the PR body.

Before you push more commits to a branch of those packages that has an open PR (`gh pr view` in the
package dir), run `pr-review` again on only the new commits: pass the range `origin/<branch>..HEAD`, the
previous findings and what you did about them, and `effort: "medium"`. This covers the fixes of the previous
review too. Skip it when the new commits only touch the changelog, docs text, formatting or a typo. Put what
you did not take into a PR comment.

PRs of the monorepo and the docs skip this.

## Bugs in Zag.js

When a bug comes from Zag.js (a machine or the vanilla adapter) and not from how the library uses it, fix it in Zag
instead of working around it here: an issue and, where possible, a pull request on `chakra-ui/zag`. First check
`upstream/v2`: when it is fixed there but not released, wait for the release (see the `zag-update` skill).

Run the `zag-upstream` agent of `html-primitives` (`../html-primitives/.claude/agents/`) with the failure scenario,
in a session of that repository. It confirms the cause in the Zag source, checks for an
existing issue, and writes `issue.md` and `plan.md` to `.claude/plans/<slug>/` in the fork (`../zag`, `jramke/zag`),
without our library in them. A session in the fork implements the plan. Add a workaround here only when the user
asks for one, mark it `// TODO(zag#<issue>)`, and remove it with the Zag release that fixes it.

## Claude skill for library users

`packages/fluid-primitives/` is itself a Claude Code plugin and marketplace (`.claude-plugin/`, `skills/fluid-primitives/SKILL.md`)
that ships to users from the library repo. `SKILL.md` is hand-written and carries no API data: it sends the agent to `/llms.txt` and the per-page `.md`
endpoints, so keep a component page's `API Reference` and `Anatomy` sections intact. `npm run version` also bumps `plugin.json`.

A shortcode that emits HTML in the `.md` branch (random ids) pollutes what agents read. Give it a Markdown branch, as `ui:alert` has.

## TypeScript Guidelines

### Compiler Settings

- Strict mode enabled (`strict: true`)
- No unused locals or parameters (`noUnusedLocals`, `noUnusedParameters`)
- ES Modules (`"type": "module"`)
- Target: ESNext with DOM libs

### Import Style

```typescript
// Namespace imports for Zag.js packages
import * as accordion from '@zag-js/accordion';

// Named imports for internal modules
import { Component, Machine, normalizeProps } from '../../Client';

// Type-only imports when importing only types
import type { FieldContext } from 'html-primitives';
```

### Component Class Pattern

The classes are those of [html-primitives](https://github.com/jramke/html-primitives) (the repo next to this one),
which mounts the parts Fluid rendered in their first state. A primitive re-exports its class, or extends
it for what is Fluid's own:

```typescript
// nothing of Fluid's own
export { Tabs } from 'html-primitives/tabs';

// a default, a prop only Fluid has, an input PHP rendered
export class Popover extends BasePopover {
    transformProps(props: PopoverProps): PopoverProps {
        return { ...props, positioning: { gutter: 6, ...props.positioning } };
    }
}
```

- What is not Fluid's own belongs in html-primitives: the Field binding, the machines of Form, Field and Input, a fix around Zag.
  Change and release it there, then raise its version in `packages/fluid-primitives/package.json` and run
  `npm install` in the package and here, as both have a lock file.
- A getter argument of an item (`disabled`) goes through `ui:part(item: {...})`, never back from the DOM.
- A class without a html-primitives counterpart extends `ZagComponent`, or `Component` when it renders its parts itself
  (Pagination, Toaster). Both need `static componentName` (camelCase). Not `name`: every class gets its own
  auto-assigned `Function.prototype.name`, which would silently shadow an inherited `static name`.

`new Accordion(props)` only stores the props. `init()` runs `transformProps()` once - its result is
`userProps` - then builds the machine and api from it (`initMachine()`, `initApi()`), renders and
starts the machine. So `machine`/`api` don't exist before `init()`, and a field assigned inside
`initMachine()` is safe: no overridable hook runs from the base constructor, before the subclass' field
initializers.

### Entry File Pattern

Each styled component (the registry of the library, `packages/docs/Resources/Private/Components/ui`) has an
auto-mount entry file (`*.entry.ts`). Pass the class, and a callback after it only for what the server cannot send:

```typescript
import { mountAll } from 'fluid-primitives';
import { Accordion } from 'fluid-primitives/accordion';

mountAll('ui:accordion', Accordion);
```

Run `ddev typo3 ui:types` after you change a client prop of a component in the docs, demos or benchmarks. It
writes `types.generated/fluid-primitives.d.ts`, which types the `props` of the callbacks.

### Naming Conventions (TypeScript)

- **PascalCase**: Classes (`Accordion`, `Component`, `Machine`)
- **camelCase**: Methods, variables, functions (`initMachine`, `spreadProps`)
- **Static `componentName`**: Required on component classes (lowercase) - deliberately not `name`, see the Component Class Pattern above

## PHP Guidelines

### Class Organization

Namespaces mirror `Classes/` subfolders 1:1 (PSR-4):

```php
namespace Jramke\FluidPrimitives\Contexts;
namespace Jramke\FluidPrimitives\ViewHelpers;
namespace Jramke\FluidPrimitives\Service;
```

`Classes/` is organized by what each class _is_, not by which class it was originally split out of - when extracting a collaborator, place it in the folder matching its role, not next to the class it came from.

- **`Contexts/`** - per-component state exposed to templates as `context.*` (see Context Class Pattern below).
- **`ViewHelpers/`** - Fluid ViewHelpers, the `ui:` namespace.
- **`Service/`** - stateless or DI'd collaborators with real behavior. `Service/Component/` holds `ComponentRenderer`'s own rendering-pipeline collaborators specifically (argument/identity resolution, context merging, hydration collection).
- **`Factory/`** - classes with a `create()` method that build and wire up another object, typically because that object needs a runtime value (a dynamic class name, the caller's own `$this`) that can't be autowired - see Dependency Injection below.
- **`Domain/Dto/`** - plain data carriers with no framework dependencies. Nothing here extends `AbstractDomainObject` - if it did, it'd be an Extbase persisted entity and `Domain/Model` would be the right name; since nothing does, `Dto` is accurate.
- **`Utility/`** - pure, stateless helpers (mostly static methods, occasionally an instantiated zero-dependency class kept instantiable for testability, e.g. `ExtbaseFormFieldNamer`). Not for anything with a real service dependency in its constructor - that belongs in `Service/`.
- **`Command/`** - CLI commands and command-specific collaborators (e.g. `ComponentFileWriter`, only ever used by `ComponentAddCommand`). Keep those adjacent rather than promoting them to `Service/` - they're not reusable outside their one command.
- **`Registry/`** - process-lifetime singletons (`HydrationRegistry`, `PortalRegistry`) and their own collaborators.
- **`Pagination/`** - TYPO3 pagination classes that users create in their controllers (`UrlAwarePaginator`, a `PaginatorInterface` decorator).
- **`Traits/`** - behavior shared across multiple `Contexts/` classes; see Dependency Injection below for how they declare their host-class requirements.
- **`Types/`** - everything `ui:types` needs to write the TypeScript types of the client props. Only the command itself is in `Command/`.

### Dependency Injection

Every class under `Classes/` is auto-registered as an autowired TYPO3 service (`Configuration/Services.yaml`, `resource: '../Classes/*'`). Default to constructor injection for any collaborator that's part of this codebase - don't manually `new` it.

**When a class is already container-resolved with no extra constructor args** (a `Contexts/` class via `ComponentContextFactory::create()`'s `GeneralUtility::makeInstance($className)`, a Console `Command/` tagged `console.command`), just add the dependency as a normal typed constructor parameter - autowiring handles the rest.

**When an object needs both DI'd collaborators and a per-call runtime value that can't be autowired** (a dynamic class name, the caller's own `$this`), don't mix manual `new` with constructor injection, and don't bolt the runtime value on with a setter after construction either - a setter writing to a `readonly` property can't be proven by static analysis to run only once (`mago analyze` flags it as `possibly-invalid-property-write`), even where the real call graph guarantees it. Give the class a `Factory/` counterpart instead: the factory constructor-injects the DI'd collaborators (it holds no per-call state itself, so it stays safely container-shared) and its `create(...)` method takes the runtime value as a parameter, building the target object complete in one call - so the target class keeps a single, fully-promoted `readonly` constructor and never needs a setter. See `ComponentRendererFactory`, which builds `ComponentRenderer` (whose `componentResolver` is the calling `AbstractComponentCollection`'s own `$this`, not a generic service):

```php
#[Autoconfigure(public: true)]
final readonly class SomeFactory
{
    public function __construct(
        private SomeCollaborator $collaborator,
    ) {}

    public function create(SomeRuntimeValue $value): SomeTarget
    {
        return new SomeTarget($value, $this->collaborator);
    }
}
```

`GeneralUtility::makeInstance()` is still the right tool for:

- **Dynamic class-name resolution** - the target class is only known at runtime (e.g. resolving a Context subclass by name in `ComponentContextFactory`). A container can't autowire "whichever class this string names."
- **Static methods and Fluid ViewHelpers** - Fluid instantiates ViewHelpers itself, outside TYPO3's DI graph, so there's no `$this` to inject into; the same applies to any purely-static `Utility/` class.

Two `Symfony\Component\DependencyInjection\Attribute\Autoconfigure` flags matter here:

- **`public: true`** - required on any class fetched via `GeneralUtility::makeInstance()`/`$container->get()` from _outside_ the container's own constructor-graph wiring (an entry point: a `Factory/`). A component context does not need it, see below. Not needed for a class only ever reached as another service's constructor-injected dependency.
- **`shared: false`** - needed when an object holds per-caller state bound at construction, so a cached singleton instance can't leak one caller's binding into another's.
  A component context needs neither flag: `Configuration/Services.php` registers every `ComponentContextInterface`
  of the container (a project's own context too) as public and non-shared, so each root gets its own instance and a
  context may keep state in its own fields. `GlobalContext` is not a component context and stays one per request.

### Exceptions

Throw the library's own exceptions from `Jramke\FluidPrimitives\Exception\`, never a bare `\RuntimeException`
or `\InvalidArgumentException` (`Unit/ExceptionHierarchyTest` fails on one). Each implements `ExceptionInterface`,
so a user can catch all of them, and one class stands for one case, so a user can tell cases apart without
reading the message.

Raised while a template renders by what the author did (a part outside its root, a wrong or missing prop,
an unknown option): extend the matching `TYPO3Fluid\Fluid\Core\ViewHelper\` exception. Fluid's
`ViewHelperInvoker` only catches those, and its error handler then wraps them in a plain `ViewHelper\Exception`
that names the template - so a test finds the library's exception through `getPrevious()`
(`FunctionalTestCase::assertRenderThrows()`).
Code without a Fluid dependency (`Domain/Dto`, registries, CLI) extends the SPL class. The code that calls a
DTO in a render translates its exception and adds what the DTO cannot know, as `ListCollectionViewHelper` does
for `groupSort`. Invariants (`$this->renderingContext ?? throw ...`) stay `\LogicException`. Keep the error code
when you move a throw, and never reuse one.

### Strict Types

Always use strict types declaration:

```php
<?php

declare(strict_types=1);
```

### Context Class Pattern

```php
class AccordionContext extends AbstractComponentContext
{
    public function getItemState(array $item): object
    {
        // Return state object for template consumption
    }
}
```

### Narrowing `mixed` with `Typed::`

`AbstractComponentContext::get()` and ViewHelper `$this->arguments[...]` are untyped by nature - Fluid
template variables carry no static type. Use `Jramke\FluidPrimitives\Utility\Typed` (`int`/`intOrNull`,
`float`/`floatOrNull`, `string`/`stringOrNull`, `bool`/`boolOrNull`, `arrayOrNull`) to narrow them at the
call site instead of ad-hoc `is_string()`/cast checks, e.g. `Typed::stringOrNull($this->arguments['label'])`.

`Typed::bool()`/`boolOrNull()` only recognize explicit boolean keywords (`'true'/'1'/'yes'/'on'` etc.), not
PHP's general truthy coercion - using it on a `type="string"` prop (e.g. a CSS length like `"200px"`)
silently collapses to the default instead of testing truthiness. For that, cast the narrowed string instead:
`(bool)Typed::stringOrNull($x)`.

## Fluid Template Guidelines

### Props Definition

```html
<ui:prop name="variant" type="string" optional="{true}" default="primary" />
<ui:prop name="disabled" type="boolean" optional="{true}" client="{true}" />
```

### Part Pattern (for hydration)

```html
<div
    {f:if(condition: class, then: 'class="{class}"')}
    {ui:part(name: 'root', value: myOptionalValue, data: refData)}
    {ui:attributes()}>
    <f:slot />
</div>
```
