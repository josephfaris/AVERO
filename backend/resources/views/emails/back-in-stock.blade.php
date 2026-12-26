<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Back in stock at Avero</title>
</head>
<body style="margin:0;padding:0;background-color:#FAF7F2;font-family:Arial,Helvetica,sans-serif;color:#1E1916;">
    <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#FAF7F2;padding:32px 16px;">
        <tr>
            <td align="center">
                <table width="580" cellpadding="0" cellspacing="0" style="max-width:580px;width:100%;background-color:#FFFFFF;border-radius:12px;overflow:hidden;border:1px solid #EAE2D6;">
                    <tr>
                        <td style="background-color:#1E1916;padding:24px 28px;">
                            <h1 style="margin:0;font-size:22px;font-weight:700;color:#FFFFFF;">Back in stock | متوفر تاني</h1>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding:28px;font-size:15px;line-height:1.6;color:#5C4E45;">
                            <p style="margin:0 0 14px;">
                                <strong>{{ $product->name }}</strong>@if ($alert->size) ({{ $alert->size }})@endif is available again. You asked us to let you know.
                            </p>
                            <p dir="rtl" style="margin:0 0 22px;text-align:right;">
                                <strong>{{ $product->name_ar ?: $product->name }}</strong>@if ($alert->size) ({{ $alert->size }})@endif متوفر تاني، زي ما طلبت نبلغك.
                            </p>
                            <div style="text-align:center;">
                                <a href="{{ $productUrl }}" style="display:inline-block;background-color:#C45D3E;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:14px;padding:14px 28px;border-radius:8px;">
                                    View product | شوف المنتج
                                </a>
                            </div>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
