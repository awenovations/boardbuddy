import Signup from './signup.svelte';

describe('Signup Form', () => {
	it('Should show a loading submit button', () => {
		cy.mount(Signup, { props: { loading: true } });
		cy.get('.aura-progress-ring');
	});

	describe('When loading defaults', () => {
  beforeEach(() => {
    cy.mount(Signup);
  });

  it('Should show google button', () => {
    cy.get('[data-cy=google-button]').should('contains.text', 'Continue with Google');
  });

  it('Should show apple button', () => {
    cy.get('[data-cy=apple-button]').should('contains.text', 'Continue with Apple');
  });

  it('Should show divider', () => {
    cy.get('[data-cy=divider]').should('contains.text', 'OR');
  });

  it('Should show a name input', () => {
    cy.get('[data-cy=name]');
  });

  it('Should show an email input', () => {
    cy.get('[data-cy=email]');
  });

  it('Should show a password input', () => {
    cy.get('[data-cy=password]');
  });

  it('Should show a sign up buton', () => {
    cy.get('[data-cy=sign-up]');
  });

  it('Should show a sign in link', () => {
    cy.get('[data-cy=sign-in]').should('contains.text', 'Already have an account?');
    cy.get('[data-cy=sign-in-link]').should('contains.text', 'Sign in');
  });

  it('Should link the Terms and Privacy Policy', () => {
    cy.get('[data-cy=consent]').should('contains.text', 'By signing up you agree to the');
    cy.get('[data-cy=terms-link]').should('have.attr', 'href', '/terms');
    cy.get('[data-cy=privacy-link]').should('have.attr', 'href', '/privacy');
  });
  });
});
