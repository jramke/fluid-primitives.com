import { extbase, mount, Template } from 'fluid-primitives';
import { Pagination } from 'fluid-primitives/pagination';

interface ArchiveEvent {
    title: string;
    city: string;
}

mount('ui:pagination', 'event-archive', Pagination, ({ props }) => {
    const pagination: Pagination = new Pagination({
        ...props,
        loadPage: async ({ page, fetchUrl, signal }) => {
            const response = await extbase.post(fetchUrl, { currentPage: page }, { signal });
            const { events } = (await response.json()) as { events: ArchiveEvent[] };

            pagination.part('events').replaceChildren(
                ...events.map(({ title, city }) => {
                    const row = new Template(pagination, 'eventTemplate');
                    row.part('title').textContent = title;
                    row.part('city').textContent = city;
                    return row;
                })
            );
        },
    });
    return pagination.init();
});
