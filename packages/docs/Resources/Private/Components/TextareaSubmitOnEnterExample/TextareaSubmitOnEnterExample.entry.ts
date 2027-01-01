import { mountAll } from 'fluid-primitives';

mountAll('ui:textareaSubmitOnEnterExample', ({ part, signal }) => {
    const form = part<HTMLFormElement>('form');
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
