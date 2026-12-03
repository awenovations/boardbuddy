import { writable } from 'svelte/store';

/** Incremented when the trial banner asks the board to open a new card. */
export const createCardRequest = writable(0);

export const requestCreateCard = () => {
	createCardRequest.update((tick) => tick + 1);
};
