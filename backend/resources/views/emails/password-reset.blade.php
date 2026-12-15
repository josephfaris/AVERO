<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Reset Your Avero Password</title>
</head>
<body style="margin:0;padding:0;background-color:#FAF7F2;font-family:Arial,Helvetica,sans-serif;color:#1E1916;">
    <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#FAF7F2;padding:32px 16px;">
        <tr>
            <td align="center">
                <table width="580" cellpadding="0" cellspacing="0" style="max-width:580px;width:100%;background-color:#FFFFFF;border-radius:12px;overflow:hidden;border:1px solid #EAE2D6;">
                    <tr>
                        <td style="background-color:#1E1916;padding:24px 28px;color:#FAF7F2;">
                            <div style="font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#EAE2D6;">Avero Account</div>
                            <h1 style="margin:6px 0 0;font-size:22px;font-weight:700;color:#FFFFFF;">Password Reset Request</h1>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding:28px;">
                            <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#5C4E45;">
                                Hi <strong>{{ $user->name }}</strong>,
                            </p>
                            <p style="margin:0 0 22px;font-size:15px;line-height:1.6;color:#5C4E45;">
                                We received a request to reset your Avero password. Click the button below to choose a new password. This link expires in <strong>60 minutes</strong>.
                            </p>

                            <div style="text-align:center;margin:24px 0;">
                                <a href="{{ $resetUrl }}" style="display:inline-block;background-color:#C45D3E;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:14px;padding:14px 28px;border-radius:8px;">
                                    Reset Password
                                </a>
                            </div>

                            <p style="margin:20px 0 0;font-size:12px;line-height:1.5;color:#8A796E;">
                                If you didn't request a password reset, you can safely ignore this email — your password will stay unchanged.
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
