
export const getNewsletterTemplate = (content: string, unsubscribeLink: string) => `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>HomeConnect Newsletter</title>
    <style>
        body { margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f4f4f4; color: #333333; }
        .container { max-width: 600px; margin: 0 auto; background-color: #ffffff; }
        .header { background: linear-gradient(135deg, #06b6d4 0%, #d946ef 100%); padding: 30px 20px; text-align: center; }
        .header h1 { color: #ffffff; margin: 0; font-size: 28px; font-weight: 700; }
        .content { padding: 40px 30px; line-height: 1.6; font-size: 16px; }
        .content h1, .content h2, .content h3 { color: #1e293b; }
        .content a { color: #06b6d4; text-decoration: none; }
        .footer { background-color: #f8fafc; padding: 20px; text-align: center; font-size: 13px; color: #64748b; border-top: 1px solid #e2e8f0; }
        .unsubscribe { display: inline-block; margin-top: 10px; color: #94a3b8; text-decoration: underline; }
        @media only screen and (max-width: 600px) {
            .content { padding: 20px; }
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>HomeConnect</h1>
        </div>
        <div class="content">
            ${content}
        </div>
        <div class="footer">
            <p>&copy; ${new Date().getFullYear()} HomeConnect. All rights reserved.</p>
            <p>You are receiving this email because you subscribed to our newsletter.</p>
            <a href="${unsubscribeLink}" class="unsubscribe">Unsubscribe</a>
        </div>
    </div>
</body>
</html>
`;
