package com.travellgo.auth;

final class OtpEmailTemplate {
    private OtpEmailTemplate() {
    }

    static String render(String code, long expiryMinutes) {
        String brandName = "Indian Travelgo";
        String safeCode = escape(code);
        return """
                <!doctype html>
                <html lang="en">
                  <head>
                    <meta charset="utf-8">
                    <meta name="viewport" content="width=device-width, initial-scale=1">
                    <meta name="x-apple-disable-message-reformatting">
                    <title>%s verification code</title>
                  </head>
                  <body style="margin:0;padding:0;background:#f3f6fa;font-family:Arial,Helvetica,sans-serif;color:#14243a;">
                    <div style="display:none;max-height:0;overflow:hidden;opacity:0;">
                      Your one-time verification code expires in %d minutes.
                    </div>
                    <table role="presentation" width="100%%" cellspacing="0" cellpadding="0" style="background:#f3f6fa;padding:32px 12px;">
                      <tr><td align="center">
                        <table role="presentation" width="100%%" cellspacing="0" cellpadding="0"
                               style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden;">
                          <tr><td style="padding:28px 32px;background:#123d66;color:#ffffff;">
                            <div style="font-size:13px;font-weight:bold;letter-spacing:1.2px;text-transform:uppercase;">%s</div>
                            <h1 style="margin:10px 0 0;font-size:24px;line-height:1.3;">Verify your email</h1>
                          </td></tr>
                          <tr><td style="padding:32px;">
                            <p style="margin:0 0 16px;font-size:16px;line-height:1.6;">Use this one-time code to continue signing in:</p>
                            <div style="padding:18px 12px;background:#f1f7fc;border:1px solid #d9e8f4;border-radius:12px;text-align:center;">
                              <span style="font-size:34px;font-weight:bold;letter-spacing:10px;color:#123d66;">%s</span>
                            </div>
                            <p style="margin:18px 0 0;font-size:14px;line-height:1.6;color:#526174;">
                              This code expires in %d minutes. For your security, never share it with anyone.
                            </p>
                            <p style="margin:22px 0 0;font-size:14px;line-height:1.6;color:#526174;">
                              If you did not request this code, you can safely ignore this email.
                            </p>
                          </td></tr>
                          <tr><td style="padding:18px 32px;border-top:1px solid #e8edf2;font-size:12px;line-height:1.5;color:#738095;">
                            This is an automated message from %s. Please do not reply.
                          </td></tr>
                        </table>
                      </td></tr>
                    </table>
                  </body>
                </html>
                """.formatted(brandName, expiryMinutes, brandName, safeCode, expiryMinutes, brandName);
    }

    private static String escape(String value) {
        return value.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
                .replace("\"", "&quot;").replace("'", "&#39;");
    }
}
