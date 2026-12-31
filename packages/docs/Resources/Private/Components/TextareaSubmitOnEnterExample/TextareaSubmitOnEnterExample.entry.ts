import { mountAll } from 'fluid-primitives';

mountAll('ui:textareaSubmitOnEnterExample', ({ markers, signal }) => {
    const form = markers.part<HTMLFormElement>('form');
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
