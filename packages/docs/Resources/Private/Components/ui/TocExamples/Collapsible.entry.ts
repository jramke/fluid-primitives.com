import { mount, mountAll } from 'fluid-primitives';
import { Toc } from 'fluid-primitives/toc';

mountAll('ui:tocExamples.collapsible', ({ props, optionalPart }) => {
    const ring = optionalPart('ring');
    const number = optionalPart('number');
    const label = optionalPart('label');
    if (!ring || !number || !label) return;

    mount('ui:toc', `${props.id}-toc`, Toc, ({ props }) => {
        const toc = new Toc({
            ...props,
            onActiveChange: ({ activeIds }) => {
                const index = toc.api.items.findIndex(item => item.value === activeIds[0]);
                ring.style.setProperty('--progress', String((index + 1) / toc.api.items.length));
                number.textContent = String(index + 1);
                label.textContent = toc.parts('link')[index]?.textContent?.trim() ?? '';
            },
        });
        return toc.init();
    });
});
