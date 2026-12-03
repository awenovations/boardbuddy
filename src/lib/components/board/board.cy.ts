import Board from './board.svelte';

describe('when loading buddy board', () => {
	beforeEach(() => {
		cy.viewport(1280, 720);
	});

	describe('when loading an empty board', () => {
		beforeEach(() => {
			cy.mount(Board);
		});

		it('Should show 5 columns on the board', () => {
			cy.get('[data-cy=column-header]').should('have.length', 4);
		});

		it('Should have Backlog column', () => {
			cy.get('[data-cy=column-header]').should('contains.text', 'Backlog');
		});

		it('Should have To Do column', () => {
			cy.get('[data-cy=column-header]').should('contains.text', 'To Do');
		});

		it('Should have In Progress column', () => {
			cy.get('[data-cy=column-header]').should('contains.text', 'In Progress');
		});

		it('Should have Done column', () => {
			cy.get('[data-cy=column-header]').should('contains.text', 'Done');
		});

		it('Should show add button', () => {
			cy.get('[data-cy=add-button]').should('have.length', 4);
		});
	});

	describe('when task cards are present', () => {
		it('should show a few cards', () => {
			cy.mount(Board, {
				props: {
					cards: [
						{
							_id: '3cb834af-b714-40be-81b0-93c1c73bca33',
							taskName: 'Test',
							description: 'test',
							assignee: 'test',
							taskType: 'user story',
							user_id: '104383507739409303538',
							order: 0,
							column: 'Backlog'
						},
						{
							_id: '3cb834ag-b714-40be-81b0-93c1c73bca33',
							taskName: 'Test 2',
							description: 'test 2',
							assignee: 'test 2',
							taskType: 'user story',
							user_id: '104383507739409303538',
							order: 0,
							column: 'Done'
						},
						{
							_id: '3cb834ag-b714-40be-81b0-93c1c73bca33',
							taskName: 'Test 2',
							description: 'test 2',
							assignee: 'test 2',
							taskType: 'user story',
							user_id: '104383507739409303538',
							order: 0,
							column: 'In Progress'
						},
						{
							_id: '3cb834ag-b714-40be-81b0-93c1c73bca33',
							taskName: 'Test 2',
							description: 'test 2',
							assignee: 'test 2',
							taskType: 'user story',
							user_id: '104383507739409303538',
							order: 0,
							column: 'To Do'
						}
					]
				}
			});

			cy.get('[data-cy=task-card]').should('have.length', 4);
		});
	});

	describe('when a description contains raw html tags', () => {
		it('keeps every column and renders the tags as text', () => {
			cy.mount(Board, {
				props: {
					cards: [
						{
							_id: 'xss-backlog',
							taskName: 'Broken',
							description: '<title>unclosed <script>alert(1)</script> <svelte:head> Array<string>',
							assignee: 'Ada',
							taskType: 'bug fix',
							user_id: 'user',
							order: 0,
							column: 'Backlog'
						},
						{
							_id: 'quill-progress',
							taskName: 'Doing',
							description: '<p>Hello <strong>bold</strong></p>',
							assignee: 'Ada',
							taskType: 'user story',
							user_id: 'user',
							order: 0,
							column: 'In Progress'
						},
						{
							_id: 'diagram-done',
							taskName: 'Finished',
							description:
								'<img class="drawio-diagram" src="data:image/svg+xml;base64,PHN2Zy8+" data-drawio="QQ==">',
							assignee: 'Ada',
							taskType: 'user story',
							user_id: 'user',
							order: 0,
							column: 'Done'
						}
					]
				}
			});

			cy.get('[data-cy=column-header]').should('have.length', 4);
			cy.contains('[data-cy=column-header]', 'In Progress').should('be.visible');
			cy.contains('[data-cy=column-header]', 'Done').should('be.visible');
			cy.contains('[data-cy=task-card-body]', '<title>').should('be.visible');
			cy.contains('[data-cy=task-card-body]', 'Array<string>').should('be.visible');
			cy.get('[data-cy=task-card-body] script').should('not.exist');
			cy.get('[data-cy=task-card-body] title').should('not.exist');
			cy.get('[data-cy=task-card-body] strong').should('contain', 'bold');
			cy.get('img.drawio-diagram')
				.should('have.attr', 'data-drawio', 'QQ==')
				.and('have.attr', 'src')
				.and('include', 'data:image/svg+xml');
		});
	});
});
