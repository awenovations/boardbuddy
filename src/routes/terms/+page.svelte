<script lang="ts">
	import PublicShell from '$lib/components/marketing/public-shell.svelte';
</script>

<PublicShell
	title="BoardBuddy Terms of Service"
	description="Terms for using the hosted BoardBuddy kanban board, diagrams, and MCP server at boardbuddy.cloud."
	current="terms"
>
	<article class="legal">
		<h1>BoardBuddy Terms of Service</h1>
		<p class="meta">
			<strong>Effective date:</strong> December 3, 2026
			<span aria-hidden="true">·</span>
			<strong>Last updated:</strong> December 3, 2026
		</p>
		<nav class="toc" aria-label="On this page">
			<a href="#service">1. The Service</a>
			<a href="#account">2. Your account</a>
			<a href="#trial">3. Free trial</a>
			<a href="#lifetime">4. Lifetime access</a>
			<a href="#shutdown">4a. If we discontinue</a>
			<a href="#refunds">5. Refunds</a>
			<a href="#use">6. Acceptable use</a>
			<a href="#mcp">7. MCP API keys</a>
			<a href="#content">8. Your content</a>
			<a href="#property">9. Our property</a>
			<a href="#availability">10. Availability</a>
			<a href="#termination">11. Termination</a>
			<a href="#disclaimers">12. Disclaimers</a>
			<a href="#liability">13. Liability</a>
			<a href="#law">14. Governing law</a>
			<a href="#changes">15. Changes</a>
			<a href="#contact">16. Contact</a>
		</nav>
		<p>
			These Terms govern your use of BoardBuddy at
			<a href="https://boardbuddy.cloud">https://boardbuddy.cloud</a>
			(the "Service"), operated by Benjamin Knox ("BoardBuddy", "we", "us"). By creating an account or
			using the Service you agree to these Terms and our <a href="/privacy">Privacy Policy</a>. If
			you don't agree, don't use the Service.
		</p>

		<h2 id="service">1. The Service</h2>
		<p>
			BoardBuddy is a browser-based kanban board with built-in draw.io diagrams and an MCP (Model
			Context Protocol) server that lets AI tools you choose read and change your cards using an API
			key.
		</p>

		<h2 id="account">2. Your account</h2>
		<p>
			You must provide accurate information, confirm your email address, and keep your credentials
			and API keys secure. You are responsible for all activity under your account and API keys.
			Notify us promptly at <a href="mailto:ben@knoxes.email">ben@knoxes.email</a> if you suspect unauthorized
			access.
		</p>

		<h2 id="trial">3. Free trial</h2>
		<p>
			New accounts get a free trial of 3 days from account creation. No credit card is required.
			When the trial ends, you need to purchase lifetime access to continue using the Service. These
			Terms do not state how long data from an unpaid account is kept after the trial. See the
			<a href="/privacy">Privacy Policy</a>.
		</p>

		<h2 id="lifetime">4. Lifetime access and payment</h2>
		<ul>
			<li>
				Lifetime access is a one-time payment of <strong>$30 USD</strong>. It is not a subscription
				and does not renew. These Terms do not state whether that price includes taxes.
			</li>
			<li>"Lifetime" means for as long as BoardBuddy is offered and operated by us.</li>
			<li>It is a personal, non-transferable license for one account.</li>
			<li>
				Payments are processed by Stripe. Your use of Stripe is subject to Stripe's terms and
				privacy policy. We do not store your card number.
			</li>
			<li>
				We may change the price for new customers at any time. A price change does not affect
				accounts that have already purchased lifetime access.
			</li>
			<li>
				We intend to keep improving the Service. We do not promise any specific feature or release
				schedule.
			</li>
		</ul>

		<h2 id="shutdown">4a. If we discontinue the Service</h2>
		<p>
			The BoardBuddy source code is published under the MIT license at
			<a href="https://github.com/awenovations/boardbuddy">github.com/awenovations/boardbuddy</a>.
			You can delete your account at any time in Settings. An AI tool you connect can read your
			cards through the MCP server. This section does not set a shutdown notice period, an export
			tool, or a shutdown refund.
		</p>

		<h2 id="refunds">5. Refunds</h2>
		<p>
			Email <a href="mailto:ben@knoxes.email">ben@knoxes.email</a> if you have a question about a purchase.
			These Terms do not set a voluntary refund window. Nothing in this section limits rights you have
			under mandatory consumer law. When a refund is issued, it is sent to the original payment method
			through Stripe.
		</p>

		<h2 id="use">6. Acceptable use</h2>
		<p>
			Don't use the Service to break the law, infringe others' rights, upload malware, attempt to
			access other users' data, probe or overload the Service, circumvent the trial or payment,
			share or resell your account or API keys, or abuse the MCP server (for example automated
			traffic that degrades the Service for others). We may suspend or terminate accounts that
			violate this section.
		</p>

		<h2 id="mcp">7. MCP API keys and AI tools</h2>
		<p>
			An MCP API key gives whoever holds it the ability to list, create, edit, move, and delete
			cards in your account. Treat it like a password: store it securely, don't commit it to public
			repositories, and revoke it in Settings if exposed. Actions taken through your key, including
			by an AI tool acting on your instructions or on its own, are treated as your actions. AI tools
			and models you connect are third-party services outside our control; we are not responsible
			for their output, actions, or data handling. Review what your AI tool changes on the board.
		</p>

		<h2 id="content">8. Your content</h2>
		<p>
			You own the content you create in BoardBuddy. You grant us a limited license to host, store,
			process, and display it solely to operate and provide the Service to you (including returning
			it to AI tools you connect). You are responsible for your content and for having the rights to
			it. You can delete your content or your account at any time in Settings.
		</p>

		<h2 id="property">9. Our property</h2>
		<p>
			The Service, its design, and branding are ours. The BoardBuddy source code is published at
			github.com/awenovations/boardbuddy under the MIT license. That license governs the code. These
			Terms govern your use of the hosted Service at boardbuddy.cloud. Third-party components (for
			example draw.io / diagrams.net) are subject to their own licenses and terms.
		</p>

		<h2 id="availability">10. Availability and changes</h2>
		<p>
			We work to keep the Service available, but we provide it without a guaranteed uptime or
			service-level agreement. It may be interrupted for maintenance or for reasons beyond our
			control. We may modify the Service.
		</p>

		<h2 id="termination">11. Termination</h2>
		<p>
			You may stop using the Service and delete your account at any time. We may suspend or
			terminate your access if you breach these Terms or misuse the Service. A refund of your
			purchase is made only where required by law. Sections that by nature should survive
			(ownership, disclaimers, and liability limits) survive termination.
		</p>

		<h2 id="disclaimers">12. Disclaimers</h2>
		<p>
			THE SERVICE IS PROVIDED "AS IS" AND "AS AVAILABLE" WITHOUT WARRANTIES OF ANY KIND, EXPRESS OR
			IMPLIED, INCLUDING MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, AND NON-INFRINGEMENT. WE
			DO NOT WARRANT THAT THE SERVICE WILL BE UNINTERRUPTED, ERROR-FREE, OR SECURE, OR THAT DATA
			WILL NEVER BE LOST. YOU ARE RESPONSIBLE FOR KEEPING COPIES OF CONTENT YOU CANNOT AFFORD TO
			LOSE. Some jurisdictions don't allow certain disclaimers, so some of these may not apply to
			you.
		</p>

		<h2 id="liability">13. Limitation of liability</h2>
		<p>
			TO THE MAXIMUM EXTENT PERMITTED BY LAW, BOARDBUDDY AND ITS OPERATOR WILL NOT BE LIABLE FOR
			INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, OR FOR LOST PROFITS, DATA,
			OR GOODWILL, ARISING FROM YOUR USE OF THE SERVICE. OUR TOTAL LIABILITY FOR ANY CLAIM RELATING
			TO THE SERVICE WILL NOT EXCEED THE AMOUNT YOU PAID US FOR THE SERVICE. NOTHING IN THESE TERMS
			EXCLUDES LIABILITY THAT CANNOT BE EXCLUDED BY LAW.
		</p>

		<h2 id="law">14. Governing law</h2>
		<p>
			These Terms do not name a governing law, a court, or an arbitration clause. Mandatory consumer
			protections where you live still apply.
		</p>

		<h2 id="changes">15. Changes to these Terms</h2>
		<p>
			We may update these Terms. We'll post the new version here with a new effective date.
			Continued use of the Service after that date means you accept the updated Terms.
		</p>

		<h2 id="contact">16. Contact</h2>
		<p>
			Benjamin Knox · <a href="mailto:ben@knoxes.email">ben@knoxes.email</a> ·
			<a href="https://knox.pro">https://knox.pro</a>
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
