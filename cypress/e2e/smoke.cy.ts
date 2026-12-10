/// <reference types="cypress" />

describe('smoke', () => {
	it('loads the landing page and the sign-in page', () => {
		cy.visit('/');

		cy.title().should('contain', 'BoardBuddy');
		cy.get('h1').should('be.visible').and('contain.text', 'Simple kanban');
		cy.contains('a', 'Login').should('be.visible').and('have.attr', 'href', '/signin');

		cy.visit('/signin');

		cy.get('[data-cy=email]').should('be.visible');
		cy.get('[data-cy=password]').should('be.visible');
		cy.get('[data-cy=sign-in]').should('be.visible').and('contain.text', 'Sign in');
	});
});
