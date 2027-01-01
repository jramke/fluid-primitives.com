# Translations

**Turns the texts of a `translations` prop into the functions a state machine wants.**

Many translations depend on state: the name of a file, the number of a page, the item a screen reader announces. A machine wants a function for those, but Fluid has no callbacks. A template writes a text with `%placeholders%` instead, a client script can pass the text or the function.

## Usage

In a template, write the text. The `%` form survives Fluid, a curly-brace placeholder would be read as a variable:

```html
<ui:pagination.root translations="{itemLabel: 'Page %page% of %totalPages%'}">
    ...
</ui:pagination.root>
```

In a client script, pass the function itself:

```typescript
import { mountAll } from 'fluid-primitives';
import { Pagination } from 'fluid-primitives/pagination';

mountAll('primitives:pagination', Pagination, ({ props }) =>
    new Pagination({
        ...props,
        translations: {
            ...props.translations,
            itemLabel: ({ page, totalPages }) => `Page ${page} of ${totalPages}`,
        },
    }).init()
);
```

## Give each state its own text

A text that depends on a state can be one text per case. Cases you leave out keep the text of the language file, unless you write `other`, which covers them all:

```html
<ui:clipboard.root
    value="SUMMER24"
    translations="{triggerLabel: {idle: 'Copy the code', copied: 'Code copied'}}"
>
    ...
</ui:clipboard.root>
```

| Component     | Translation         | Cases               | Placeholders             |
| ------------- | ------------------- | ------------------- | ------------------------ |
| Clipboard     | `triggerLabel`      | `idle`, `copied`    |                          |
| PasswordInput | `visibilityTrigger` | `hidden`, `visible` |                          |
| Select        | `itemAnnouncement`  | `selected`, `other` | `%label%`, `%value%`     |
| Combobox      | `resultsCount`      | plural forms        | `%count%`                |
| FileUpload    | `filesAdded`        | plural forms        | `%fileNames%`, `%count%` |
| Pagination    | `itemLabel`         | `last`, `other`     | `%page%`, `%totalPages%` |

The plural forms are those of the `lang` of your `<html>`: `one` and `other` in English and German, also `few` and `many` in Polish. A form without a text takes `other`, so write that one too. Write the number as `%count%` in every form, `one` covers 21 and 31 too in some languages.

A single text, `triggerLabel: 'Copy the code'`, covers every case.

## Build a component with translations

Describe each translation the machine wants as a function with `translation()`, and pass them to `defineComponent()`. The prop then takes a text or a function:

```typescript
import * as playlist from './playlist';
import { defineComponent, translation } from 'fluid-primitives';

export class Playlist extends defineComponent('playlist', playlist, {
    translations: {
        // '%count% songs' or {one: '%count% song', other: '%count% songs'}
        total: translation(
            (count: number) => ({ count }),
            count => count
        ),
        toggle: translation(null, (playing: boolean) => (playing ? 'playing' : 'paused')),
    },
}) {}
```

The first function returns the values of the placeholders, `null` if there are none. The second one picks the case and is optional, a number stands for its plural form. A class that extends `ZagComponent` has them as `static translations`. If it overrides `transformProps()`, call `super.transformProps()` in it.

A class that extends `Component` calls the result itself: `total('%count% songs')` is the function for the machine.

In PHP, `HasTranslationsTrait` puts the `translations` prop over the texts of your language file, and its `translationOfCase()` returns the text of a case for the first render.

Use `fillPlaceholders()` where you build the text yourself. A placeholder without a value stays as written.

## API Reference

{% component: "ui:apiReference", arguments: { "symbol": "translation" } %}

{% component: "ui:apiReference", arguments: { "symbol": "fillPlaceholders" } %}

{% component: "ui:apiReference", arguments: { "symbol": "TranslationText" } %}

{% component: "ui:apiReference", arguments: { "symbol": "PlaceholderValues" } %}
