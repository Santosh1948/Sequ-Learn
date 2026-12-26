const escapeHtml = require("./helpers/escape-html");

const renderEmailLayout = ({
    title,
    previewText,
    body
}) => {
    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${escapeHtml(title)}</title>
</head>

<body style="margin:0;padding:24px;background:#f4f4f5;font-family:Arial,sans-serif;">

    <div style="display:none;max-height:0;overflow:hidden;">
        ${escapeHtml(previewText)}
    </div>

    <div style="max-width:560px;margin:0 auto;padding:32px;background:#ffffff;border-radius:8px;">

        <h2 style="color:#2563eb;margin-bottom:24px;">
            PerformX
        </h2>

        ${body}

        <hr style="margin-top:32px;border:none;border-top:1px solid #e5e7eb;">

        <p style="color:#71717a;font-size:12px;">
            This is an automated email from PerformX. Please do not reply.
        </p>

    </div>

</body>
</html>
`;
};

module.exports = {
    renderEmailLayout
};
