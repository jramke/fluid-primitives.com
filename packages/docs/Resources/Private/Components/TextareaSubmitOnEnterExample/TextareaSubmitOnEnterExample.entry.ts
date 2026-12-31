import { mountAll } from 'fluid-primitives';

mountAll('ui:textareaSubmitOnEnterExample', ({ optionalPart, signal }) => {
    const form = optionalPart<HTMLFormElement>('form');
    if (!form) return;

    form.addEventListener(
        'submit',
        event => {
            event.preventDefault();
            alert('Form submitted');
        },
        { signal }
    );
});
