export function escapeHtml(value: string) {
	return value
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;');
}

/** Short labeled link, matching the support link color in the verify and reset mail. */
export function inlineLink(href: string, label: string) {
	return `<a class="inline" href="${escapeHtml(href)}">${escapeHtml(label)}</a>`;
}

/**
 * Same shell as the verify and reset messages: Roboto wordmark, tagline,
 * 490px bordered card, and the charcoal button. Dark mode only overrides
 * those colors; the light layout stays the one already in production.
 */
export function renderBoardBuddyEmail(input: {
	title: string;
	preheader?: string;
	bodyHtml: string;
	footerHtml?: string;
}) {
	const title = escapeHtml(input.title);
	const preheader = escapeHtml(input.preheader ?? '');
	return `<!doctype html>
<html lang="en" dir="auto">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>${title}</title>
<style>
  body{margin:0;padding:0;background:#f5f5f5;-webkit-text-size-adjust:100%;word-spacing:normal}
  table,td{border-collapse:collapse}
  .copy,.copy a,.fine,.fine a{overflow-wrap:anywhere;word-break:break-word}
  .inline{color:#005da8;text-decoration:underline}
  @media (prefers-color-scheme: dark){
    body,.page{background:#121316 !important}
    .card-cell{background:#1c1e22 !important;border-color:#3a3d44 !important}
    .copy,.title,.fine{color:#e6e7ea !important}
    .wordmark,.tagline{color:#8aa3d1 !important}
    .btn,.btn-cell{background:#8aa3d1 !important}
    .btn{color:#10131a !important}
    .inline,.fine a{color:#8aa3d1 !important}
  }
  @media (max-width:480px){
    .btn{display:block !important;width:auto !important}
  }
</style>
</head>
<body style="word-spacing:normal;background-color:#f5f5f5;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${preheader}&#8199;&zwnj;&#8199;&zwnj;&#8199;&zwnj;</div>
<div class="page" style="background-color:#f5f5f5;" lang="en" dir="auto">
  <table align="center" border="0" cellpadding="0" cellspacing="0" role="presentation" style="width:100%;">
    <tbody><tr><td>
      <div style="margin:0 auto;max-width:600px;">
        <table align="center" border="0" cellpadding="0" cellspacing="0" role="presentation" style="width:100%;">
          <tbody><tr>
            <td style="padding:50px 16px 0;text-align:center;">
              <div class="wordmark" style="font-family:Roboto, Arial;font-size:36px;font-weight:500;line-height:1;text-align:center;color:#5E78A8;">BoardBuddy</div>
              <div class="tagline" style="font-family:Roboto, Arial;font-size:14px;font-weight:200;line-height:1;text-align:center;color:#5E78A8;"><p style="margin:13px 0;">Simplify Your Workflow</p></div>
            </td>
          </tr></tbody>
        </table>
      </div>
    </td></tr></tbody>
  </table>
  <table align="center" border="0" cellpadding="0" cellspacing="0" role="presentation" style="width:100%;">
    <tbody><tr><td>
      <div style="margin:0 auto;max-width:600px;">
        <table align="center" border="0" cellpadding="0" cellspacing="0" role="presentation" style="width:100%;">
          <tbody><tr>
            <td style="padding:0 16px 50px;text-align:center;">
              <div style="display:inline-block;width:100%;max-width:490px;text-align:left;">
                <table border="0" cellpadding="0" cellspacing="0" role="presentation" width="100%">
                  <tbody><tr>
                    <td class="card-cell" style="background-color:#ffffff;border:1px solid #c1c2c4;padding:12px;">
                      <table border="0" cellpadding="0" cellspacing="0" role="presentation" width="100%">
                        <tbody>
                          <tr>
                            <td align="center" style="padding:30px 25px;">
                              <div class="title" style="font-family:Roboto, Arial;font-size:22px;font-weight:500;line-height:1.3;text-align:center;color:#000000;">${title}</div>
                            </td>
                          </tr>
                          ${input.bodyHtml}
                          <tr>
                            <td align="center" class="fine" style="padding:10px 25px 30px;font-family:Roboto, Arial;font-size:12px;font-weight:200;line-height:18px;text-align:center;color:#000000;">
                              Having Problems?<br>Email <a href="mailto:support@boardbuddy.cloud" style="color:#005da8;text-decoration:none;">support@boardbuddy.cloud</a>
                              ${input.footerHtml ? `<br><br>${input.footerHtml}` : ''}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </td>
                  </tr></tbody>
                </table>
              </div>
            </td>
          </tr></tbody>
        </table>
      </div>
    </td></tr></tbody>
  </table>
</div>
</body>
</html>`;
}

const copyStyle =
	'font-family:Roboto, Arial;font-size:14px;font-weight:200;line-height:21px;text-align:left;color:#000000;';

export function emailCopyRow(html: string, extra = '') {
	return `<tr><td align="left" style="padding:10px 25px;${extra}word-break:break-word;"><div class="copy" style="${copyStyle}">${html}</div></td></tr>`;
}

export function emailButtonRow(href: string, label: string) {
	const safeHref = escapeHtml(href);
	const safeLabel = escapeHtml(label);
	return `<tr><td align="center" style="padding:10px 25px 30px;word-break:break-word;"><table border="0" cellpadding="0" cellspacing="0" role="presentation" style="border-collapse:separate;width:auto;max-width:100%;"><tbody><tr><td class="btn-cell" align="center" bgcolor="#474a50" style="border-radius:5px;background:#474a50;" valign="middle"><a class="btn" href="${safeHref}" target="_blank" style="display:inline-block;background:#474a50;color:#ffffff;font-family:Roboto, Arial;font-size:18px;font-weight:normal;line-height:120%;text-decoration:none;padding:10px 25px;border-radius:5px;">${safeLabel}</a></td></tr></tbody></table></td></tr>`;
}
