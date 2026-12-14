<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>New WarmNest Order {{ $order->order_number }}</title>
</head>
<body style="margin:0;padding:0;background-color:#FAF7F2;font-family:Arial,Helvetica,sans-serif;color:#1E1916;">
    <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#FAF7F2;padding:32px 16px;">
        <tr>
            <td align="center">
                <table width="620" cellpadding="0" cellspacing="0" style="max-width:620px;width:100%;background-color:#FFFFFF;border-radius:12px;overflow:hidden;border:1px solid #EAE2D6;">
                    <tr>
                        <td style="background-color:#1E1916;padding:24px 28px;color:#FAF7F2;">
                            <div style="font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#EAE2D6;">WarmNest Admin Alert</div>
                            <h1 style="margin:6px 0 0;font-size:22px;font-weight:700;color:#FFFFFF;">New Order Received: {{ $order->order_number }}</h1>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding:24px 28px;">
                            <p style="margin:0 0 16px;font-size:14px;color:#5C4E45;">
                                Placed on <strong>{{ $order->created_at?->format('M d, Y h:i A') }}</strong> &bull;
                                Payment: <strong>{{ strtoupper($order->payment_method) }}</strong> &bull;
                                Status: <strong style="color:#C45D3E;">{{ ucfirst($order->status) }}</strong>
                            </p>

                            <div style="background-color:#FAF7F2;border:1px solid #EAE2D6;border-radius:8px;padding:16px;margin-bottom:20px;">
                                <h2 style="margin:0 0 10px;font-size:14px;text-transform:uppercase;letter-spacing:1px;color:#5C4E45;">Customer Details</h2>
                                <p style="margin:4px 0;font-size:14px;"><strong>Name:</strong> {{ $order->customer_name }}</p>
                                <p style="margin:4px 0;font-size:14px;"><strong>Phone:</strong> {{ $order->customer_phone }}</p>
                                <p style="margin:4px 0;font-size:14px;"><strong>Email:</strong> {{ $order->customer_email ?: 'Not provided' }}</p>
                                <p style="margin:4px 0;font-size:14px;"><strong>Governorate:</strong> {{ $order->governorate }}</p>
                                <p style="margin:4px 0;font-size:14px;"><strong>Address:</strong> {{ $order->address }}</p>
                                @if($order->notes)
                                    <p style="margin:6px 0 0;font-size:14px;color:#C45D3E;"><strong>Notes:</strong> {{ $order->notes }}</p>
                                @endif
                            </div>

                            <h2 style="margin:0 0 10px;font-size:14px;text-transform:uppercase;letter-spacing:1px;color:#5C4E45;">Order Items</h2>
                            <table width="100%" cellpadding="8" cellspacing="0" style="border-collapse:collapse;font-size:14px;">
                                <thead>
                                    <tr style="border-bottom:2px solid #EAE2D6;text-align:left;color:#5C4E45;">
                                        <th>Product</th>
                                        <th>Variant</th>
                                        <th align="center">Qty</th>
                                        <th align="right">Total</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    @foreach($order->items as $item)
                                        <tr style="border-bottom:1px solid #F2ECE3;">
                                            <td>{{ $item->product_name }}</td>
                                            <td style="color:#5C4E45;">
                                                {{ collect([$item->color, $item->size])->filter()->implode(' / ') ?: 'Standard' }}
                                                @if($item->sku)
                                                    <div style="font-size:11px;color:#8A796E;">SKU: {{ $item->sku }}</div>
                                                @endif
                                            </td>
                                            <td align="center">{{ $item->quantity }}</td>
                                            <td align="right">{{ number_format($item->line_total, 2) }} EGP</td>
                                        </tr>
                                    @endforeach
                                </tbody>
                            </table>

                            <table width="100%" cellpadding="4" cellspacing="0" style="margin-top:16px;font-size:14px;">
                                <tr>
                                    <td align="right" style="color:#5C4E45;">Subtotal:</td>
                                    <td align="right" width="130">{{ number_format($order->subtotal, 2) }} EGP</td>
                                </tr>
                                @if($order->discount_amount > 0)
                                    <tr>
                                        <td align="right" style="color:#4A6B5D;">Discount{{ $order->coupon_code ? " ({$order->coupon_code})" : '' }}:</td>
                                        <td align="right" style="color:#4A6B5D;">-{{ number_format($order->discount_amount, 2) }} EGP</td>
                                    </tr>
                                @endif
                                <tr>
                                    <td align="right" style="color:#5C4E45;">Shipping:</td>
                                    <td align="right">{{ $order->shipping_fee > 0 ? number_format($order->shipping_fee, 2) . ' EGP' : 'Free' }}</td>
                                </tr>
                                <tr>
                                    <td align="right" style="font-size:16px;font-weight:700;padding-top:8px;border-top:1px solid #EAE2D6;">Total Due:</td>
                                    <td align="right" style="font-size:16px;font-weight:700;color:#C45D3E;padding-top:8px;border-top:1px solid #EAE2D6;">{{ number_format($order->total, 2) }} EGP</td>
                                </tr>
                            </table>

                            <div style="margin-top:24px;text-align:center;">
                                <a href="{{ $adminUrl }}" style="display:inline-block;background-color:#C45D3E;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:14px;padding:12px 24px;border-radius:8px;">
                                    Open Order in Admin Panel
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
