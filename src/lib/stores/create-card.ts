import { writable } from 'svelte/store';

export const createCardRequest = writable(0);

export const requestCreateCard = () => {
	createCardRequest.update((tick) => tick + 1);
};
