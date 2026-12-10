<script lang="ts">
	import PublicShell from '$lib/components/marketing/public-shell.svelte';
</script>

<PublicShell
	title="BoardBuddy Privacy Policy"
	description="How BoardBuddy collects, uses, and shares information for the hosted kanban board at boardbuddy.cloud."
	current="privacy"
>
	<article class="legal">
		<h1>BoardBuddy Privacy Policy</h1>
		<p class="meta">
			<strong>Effective date:</strong> December 3, 2026
			<span aria-hidden="true">·</span>
			<strong>Last updated:</strong> December 3, 2026
		</p>
		<nav class="toc" aria-label="On this page">
			<a href="#collect">1. Information we collect</a>
			<a href="#use">2. How we use information</a>
			<a href="#ai">3. AI assistants</a>
			<a href="#sharing">4. Who we share with</a>
			<a href="#transfers">5. International transfers</a>
			<a href="#retention">6. Retention</a>
			<a href="#rights">6a. Your choices</a>
			<a href="#security">7. Security</a>
			<a href="#children">8. Children</a>
			<a href="#changes">9. Changes</a>
			<a href="#contact">10. Contact</a>
		</nav>
		<p>
			BoardBuddy ("BoardBuddy", "we", "us") is operated by Benjamin Knox. This policy explains what
			information BoardBuddy collects through <a href="https://boardbuddy.cloud"
				>https://boardbuddy.cloud</a
			>
			(the "Service"), how we use it, and your choices.
		</p>
		<p>
			Questions or requests: <a href="mailto:company@boardbuddy.cloud">company@boardbuddy.cloud</a>.
		</p>

		<h2 id="collect">1. Information we collect</h2>
		<p>
			<strong>Account information.</strong> When you sign up we collect your name and email address. If
			you sign up with email and password, your password is handled by our authentication system (Keycloak)
			and is not stored in plain text in BoardBuddy's database. If you sign in with Google or Apple, we
			receive your name and email from that provider as you authorized. We also store your account creation
			date, whether your email is verified, and your plan status (trial or lifetime).
		</p>
		<p>
			<strong>Your content.</strong> The cards and projects you create: titles, descriptions (including
			draw.io diagrams embedded in descriptions), assignee text, task type, column, and order. We store
			this so the Service can show it to you and to AI tools you connect.
		</p>
		<p>
			<strong>MCP API keys.</strong> When you generate an MCP API key we store the key, the name you gave
			it, when it was created, and when it was last used. The key is shown to you once at creation. You
			can revoke it in Settings.
		</p>
		<p>
			<strong>Payment information.</strong> Payments are processed by Stripe, Inc. We do not receive or
			store your card number. When a payment succeeds, we record that your account has lifetime access.
		</p>
		<p>
			<strong>Usage and device data.</strong> We use PostHog (United States) for product analytics. The
			in-app configuration points at a United States PostHog host, stores an identifier in your browser's
			local storage, and sends analytics requests through our own domain. It collects events about how
			you use the Service, such as pages viewed and actions taken, along with browser and device information.
			The Service does not show a separate analytics-consent banner. Our servers also log request details
			(time, method, URL, response status, and IP address) for security and troubleshooting.
		</p>
		<p>
			<strong>Cookies and local storage.</strong> We use a session cookie to keep you signed in (sessions
			last 1 day) and browser local storage for analytics, as described above. During a trial, the app
			may also store a flag in local storage so a trial reminder is shown at most once per day.
		</p>
		<p>
			<strong>Email.</strong> We use Mailgun to send transactional emails: email verification and password
			reset messages. We do not send marketing email from the Service.
		</p>
		<p>
			<strong>Bot protection.</strong> Our signup form uses Cloudflare Turnstile, which processes technical
			information from your browser to tell humans from bots.
		</p>

		<h2 id="use">2. How we use information</h2>
		<ul>
			<li>
				To provide the Service: authenticate you, store and display your cards, and run the MCP
				server for tools you connect.
			</li>
			<li>To process and confirm your payment and unlock your plan.</li>
			<li>To send transactional emails (verification and password reset).</li>
			<li>To secure the Service, prevent abuse, and fix problems.</li>
			<li>To understand usage and improve BoardBuddy.</li>
			<li>To respond to your messages and comply with legal obligations.</li>
		</ul>
		<p>
			We do not sell your personal information. BoardBuddy does not use your content to train AI
			models.
		</p>

		<h2 id="ai">3. AI assistants and the MCP server</h2>
		<p>
			BoardBuddy's MCP server lets AI tools you choose (for example Claude Code or Claude Desktop)
			read and change your cards using an API key you generate. When you connect an AI tool, the
			information returned to it (your card data and your profile) is sent to and handled by that
			tool and its provider under their terms and privacy policy, not ours. Anyone who has your API
			key can access your cards, so keep it secret and revoke it in Settings if it is exposed.
		</p>

		<h2 id="sharing">4. Who we share information with</h2>
		<p>
			We share information only with service providers that help us run BoardBuddy, and only as
			needed:
		</p>
		<ul>
			<li><strong>Stripe</strong>: payment processing.</li>
			<li>
				<strong>DigitalOcean</strong>: hosts the Service. Account and card data are stored in
				MongoDB. This policy does not name a hosting region.
			</li>
			<li><strong>Mailgun</strong>: transactional email.</li>
			<li><strong>PostHog</strong>: product analytics.</li>
			<li><strong>Cloudflare</strong>: Turnstile bot protection.</li>
			<li><strong>Google and Apple</strong>: only if you choose to sign in with them.</li>
			<li>
				<strong>diagrams.net (draw.io)</strong>: the diagram editor loads from embed.diagrams.net
				inside your browser. Diagrams you save are stored in the card description in BoardBuddy.
				This policy does not state what diagrams.net keeps during an embed session.
			</li>
		</ul>
		<p>
			We may also disclose information if required by law or to protect rights, safety, and the
			security of the Service. If BoardBuddy is sold or transferred, your information may transfer
			with the Service under this policy.
		</p>

		<h2 id="transfers">5. International transfers</h2>
		<p>
			Our providers may process data in the United States and other countries. This policy does not
			name a cross-border transfer mechanism.
		</p>

		<h2 id="retention">6. Retention and deletion</h2>
		<ul>
			<li>Your account and content are kept while your account is active.</li>
			<li>
				You can delete your account in Settings. Deleting it removes your cards, sessions,
				email-verification records, and account record. For email-and-password accounts, it also
				removes the sign-in record in our authentication system. Account deletion does not remove
				MCP API keys. Revoke those keys in Settings before you delete the account.
			</li>
			<li>Accounts that never confirm their email are automatically deleted after 7 days.</li>
			<li>
				This policy does not state an automatic deletion period for accounts whose trial has ended
				and that have not paid. You can delete the account in Settings, or email
				company@boardbuddy.cloud.
			</li>
			<li>This policy does not describe a backup retention period.</li>
			<li>
				We may keep limited records where required for taxes, fraud prevention, or legal compliance
				(for example Stripe's payment records).
			</li>
		</ul>

		<h2 id="rights">6a. Your choices and rights</h2>
		<p>
			You can update your name and password in Settings, delete your account in Settings, and revoke
			MCP API keys at any time. Depending on where you live (for example the EU/UK, or California),
			you may also have the right to request access to, correction of, or deletion of your personal
			information, to object to certain processing, and to withdraw consent. Email
			<a href="mailto:company@boardbuddy.cloud">company@boardbuddy.cloud</a>. This page does not
			state a response-time deadline. You may also complain to your local data protection authority.
			BoardBuddy does not currently offer a download-export of your boards.
		</p>

		<h2 id="security">7. Security</h2>
		<p>
			We use HTTPS, require email confirmation before use, protect signup with bot checks, let you
			revoke API keys, and rely on Stripe so card details never reach our servers. No online service
			can be perfectly secure, and we cannot guarantee absolute security. If you believe your
			account or API key has been compromised, email company@boardbuddy.cloud.
		</p>

		<h2 id="children">8. Children</h2>
		<p>
			BoardBuddy is not directed to children, and we do not knowingly collect their information.
			Contact us if you believe a child has given us data and we will delete it.
		</p>

		<h2 id="changes">9. Changes</h2>
		<p>We may update this policy. We will post the new version here and update the date above.</p>

		<h2 id="contact">10. Contact</h2>
		<p>
			Benjamin Knox · <a href="mailto:company@boardbuddy.cloud">company@boardbuddy.cloud</a>
		</p>
	</article>
</PublicShell>

<style lang="scss">
	.legal {
		max-width: 46rem;
		margin: 0 auto;
		padding: 7rem 1.5rem 4rem;
		line-height: 1.65;

		h1 {
			font: var(--aura-display2);
			color: var(--aura-secondary-60);
			margin: 0 0 1rem;
		}

		h2 {
			font: var(--aura-h3);
			color: var(--aura-secondary-60);
			margin: 2rem 0 0.75rem;
			font-size: 1.25rem;
		}

		p,
		li {
			color: var(--aura-font-color);
			font-weight: 400;
		}

		.toc {
			display: flex;
			flex-wrap: wrap;
			gap: 0.35rem 0.85rem;
			margin: 1rem 0 1.5rem;
			font-size: 0.9rem;
			font-weight: 400;
		}

		.meta {
			color: var(--aura-tertiary-60);
			margin: 0.25rem 0;
		}

		a {
			color: var(--aura-informational-50);
		}

		ul {
			padding-left: 1.25rem;
		}

		li + li {
			margin-top: 0.4rem;
		}
	}
</style>
